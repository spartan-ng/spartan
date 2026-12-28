import { readJson } from '@nx/devkit';
import type { PackageJson } from 'nx/src/utils/package-json';
import * as semver from 'semver';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import {
	getMinReleaseAgePolicy,
	isPackageMinReleaseAgeExcluded,
	isVersionEligibleForReleaseAge,
	type MinReleaseAgePolicy,
} from '../utils/min-release-age';

export const versionHealthcheck: Healthcheck = {
	name: 'Spartan - Dependency Check',
	async detect(tree, failure, skip) {
		// If there is no package.json, skip this healthcheck
		if (!tree.exists('package.json')) {
			skip('No package.json found.');
			return;
		}

		// read the package.json
		const packageJson = readJson(tree, 'package.json');

		// merge the dependencies and devDependencies
		const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };

		const dependenciesToCheck = ['@spartan-ng/brain', '@spartan-ng/cli'];
		const releaseAgePolicy = getMinReleaseAgePolicy(tree);

		for (const dep of dependenciesToCheck) {
			if (!dependencies[dep]) {
				failure(`The dependency ${dep} is not installed.`, HealthcheckSeverity.Error, true);
				continue;
			}

			const installedVersion = dependencies[dep];
			const result = await fetchEligibleLatestMetadata(dep, releaseAgePolicy);

			if (result.status === 'no_eligible_version') {
				failure(
					`No version of ${dep} satisfies the configured minimum release age policy.`,
					HealthcheckSeverity.Error,
					false,
				);
				continue;
			}

			if (result.status === 'fetch_failed') {
				failure(`Failed to fetch metadata for ${dep}.`, HealthcheckSeverity.Error, false);
				continue;
			}

			const metadata = result.metadata;
			if (semver.satisfies(metadata.version, installedVersion) || isDowngrade(installedVersion, metadata.version)) {
				continue;
			}

			failure(
				`The installed version of ${dep} is not the latest version. The latest version is ${metadata.version}.`,
				HealthcheckSeverity.Warning,
				true,
			);
		}
	},
	fix: async (tree) => {
		const packageJson = readJson(tree, 'package.json');
		const dependencies = { ...packageJson.dependencies, ...packageJson.devDependencies };
		const dependenciesToCheck = ['@spartan-ng/brain', '@spartan-ng/cli'];
		const releaseAgePolicy = getMinReleaseAgePolicy(tree);

		for (const dep of dependenciesToCheck) {
			if (!dependencies[dep]) {
				return false;
			}

			const installedVersion = dependencies[dep];
			const result = await fetchEligibleLatestMetadata(dep, releaseAgePolicy);

			if (result.status !== 'ok' || !result.metadata.version) {
				return false;
			}

			if (isDowngrade(installedVersion, result.metadata.version)) {
				continue;
			}

			// update the dependency to the latest eligible version in the respective section
			if (packageJson.dependencies?.[dep]) {
				packageJson.dependencies[dep] = `^${result.metadata.version}`;
			} else if (packageJson.devDependencies?.[dep]) {
				packageJson.devDependencies[dep] = `^${result.metadata.version}`;
			}
		}

		tree.write('package.json', JSON.stringify(packageJson, null, 2));

		return true;
	},
	prompt: 'Would you like to update to the latest versions of the dependencies?',
};

interface RegistryPackageDocument {
	'dist-tags'?: { latest?: string };
	time?: Record<string, string>;
	versions?: Record<string, PackageJson>;
}

type EligibleMetadataResult =
	| { status: 'ok'; metadata: PackageJson }
	| { status: 'fetch_failed' }
	| { status: 'no_eligible_version' };

function isDowngrade(installedRange: string, candidateVersion: string): boolean {
	const minInstalled = semver.minVersion(installedRange);
	return Boolean(minInstalled && semver.lt(candidateVersion, minInstalled));
}

async function fetchEligibleLatestMetadata(dep: string, policy: MinReleaseAgePolicy): Promise<EligibleMetadataResult> {
	const shouldHonorReleaseAge = policy.rules.length > 0 && !isPackageMinReleaseAgeExcluded(dep, policy);

	if (!shouldHonorReleaseAge) {
		const metadata = await fetchLatestMetadata(dep);
		return metadata ? { status: 'ok', metadata } : { status: 'fetch_failed' };
	}

	const document = await fetchPackageDocument(dep);
	if (!document) {
		return { status: 'fetch_failed' };
	}

	const version = resolveLatestEligibleVersion(dep, document, policy);
	if (!version) {
		return { status: 'no_eligible_version' };
	}

	return { status: 'ok', metadata: document.versions?.[version] ?? { name: dep, version } };
}

function resolveLatestEligibleVersion(
	dep: string,
	document: RegistryPackageDocument,
	policy: MinReleaseAgePolicy,
): string | null {
	const publishTimes = document.time ?? {};
	const now = Date.now();
	const latestTag = document['dist-tags']?.latest;
	const latestIsValid = Boolean(latestTag && semver.valid(latestTag));
	const allowPrereleases = latestIsValid && Boolean(semver.prerelease(latestTag!));

	const versions = Object.keys(document.versions ?? {}).filter((version) => {
		if (!semver.valid(version)) {
			return false;
		}
		if (!allowPrereleases && semver.prerelease(version)) {
			return false;
		}
		if (latestIsValid && semver.gt(version, latestTag!)) {
			return false;
		}
		return true;
	});

	const sortedVersions = semver.rsort(versions);

	for (const version of sortedVersions) {
		const publishedAt = publishTimes[version];
		const publishedAtMs = publishedAt ? new Date(publishedAt).getTime() : null;

		if (isVersionEligibleForReleaseAge(dep, version, publishedAtMs, policy, now)) {
			return version;
		}
	}

	return null;
}

async function fetchLatestMetadata(dep: string): Promise<PackageJson | null> {
	try {
		// Respect the project's configured npm registry rather than hardcoding npmjs. This keeps the check
		// correct against private registries, and lets the cli-smoke local registry (which publishes the
		// freshly built packages as "latest") match the installed version instead of flagging a false drift.
		const registry = getRegistryBase();
		const request = await fetch(`${registry}/${encodePackageName(dep)}/latest`);

		if (!request.ok) {
			return null;
		}

		return (await request.json()) as PackageJson;
	} catch {
		// offline, DNS failure, timeout, malformed JSON - treat as "could not determine latest"
		return null;
	}
}

async function fetchPackageDocument(dep: string): Promise<RegistryPackageDocument | null> {
	try {
		const registry = getRegistryBase();
		const request = await fetch(`${registry}/${encodePackageName(dep)}`);

		if (!request.ok) {
			return null;
		}

		return (await request.json()) as RegistryPackageDocument;
	} catch {
		return null;
	}
}

function getRegistryBase(): string {
	return (process.env.npm_config_registry || 'https://registry.npmjs.org').replace(/\/$/, '');
}

function encodePackageName(dep: string): string {
	return dep.startsWith('@') ? `@${encodeURIComponent(dep.slice(1))}` : dep;
}
