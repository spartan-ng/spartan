import { readJson } from '@nx/devkit';
import type { PackageJson } from 'nx/src/utils/package-json';
import * as semver from 'semver';
import { type Healthcheck, HealthcheckSeverity } from '../healthchecks';
import {
	getMinReleaseAgePolicy,
	isPackageMinReleaseAgeExcluded,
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

			const metadata = await fetchEligibleLatestMetadata(dep, releaseAgePolicy);

			if (!metadata) {
				if (releaseAgePolicy.minAgeMs && !isPackageMinReleaseAgeExcluded(dep, releaseAgePolicy)) {
					failure(
						`No version of ${dep} satisfies the configured minimum release age policy.`,
						HealthcheckSeverity.Error,
						false,
					);
				} else {
					failure(`Failed to fetch metadata for ${dep}.`, HealthcheckSeverity.Error, false);
				}
				continue;
			}

			if (!semver.satisfies(metadata.version, installedVersion)) {
				failure(
					`The installed version of ${dep} is not the latest version. The latest version is ${metadata.version}.`,
					HealthcheckSeverity.Warning,
					true,
				);
				continue;
			}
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

			const metadata = await fetchEligibleLatestMetadata(dep, releaseAgePolicy);

			if (!metadata?.version) {
				return false;
			}

			// update the dependency to the latest version in the respective section
			if (packageJson.dependencies?.[dep]) {
				packageJson.dependencies[dep] = `^${metadata.version}`;
			} else if (packageJson.devDependencies?.[dep]) {
				packageJson.devDependencies[dep] = `^${metadata.version}`;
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

async function fetchEligibleLatestMetadata(
	dep: string,
	policy: MinReleaseAgePolicy,
): Promise<PackageJson | null> {
	const shouldHonorReleaseAge = policy.minAgeMs !== null && !isPackageMinReleaseAgeExcluded(dep, policy);

	if (!shouldHonorReleaseAge) {
		return fetchLatestMetadata(dep);
	}

	const document = await fetchPackageDocument(dep);
	if (!document) {
		return null;
	}

	const version = resolveLatestEligibleVersion(document, policy.minAgeMs!);
	if (!version) {
		return null;
	}

	return document.versions?.[version] ?? { name: dep, version };
}

function resolveLatestEligibleVersion(document: RegistryPackageDocument, minAgeMs: number): string | null {
	const publishTimes = document.time ?? {};
	const now = Date.now();
	const versions = Object.keys(document.versions ?? {}).filter((version) => semver.valid(version));
	const sortedVersions = semver.rsort(versions);

	for (const version of sortedVersions) {
		const publishedAt = publishTimes[version];
		if (!publishedAt) {
			continue;
		}

		const ageMs = now - new Date(publishedAt).getTime();
		if (ageMs >= minAgeMs) {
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