import { readJson, type Tree } from '@nx/devkit';

export interface MinReleaseAgePolicy {
	minAgeMs: number | null;
	excludePatterns: string[];
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_MINUTE = 60 * 1000;

export function getMinReleaseAgePolicy(tree: Tree): MinReleaseAgePolicy {
	const excludePatterns: string[] = [];
	const ageCandidatesMs: number[] = [];

	const npmrc = readNpmrc(tree);
	addNpmMinReleaseAge(npmrc, ageCandidatesMs);
	addPnpmNpmrcMinReleaseAge(npmrc, ageCandidatesMs);
	collectNpmExcludePatterns(npmrc, excludePatterns);

	addPnpmWorkspacePolicy(tree, ageCandidatesMs, excludePatterns);
	addPnpmPackageJsonPolicy(tree, ageCandidatesMs, excludePatterns);

	addEnvPolicies(ageCandidatesMs);

	const minAgeMs = ageCandidatesMs.length > 0 ? Math.max(...ageCandidatesMs) : null;

	return { minAgeMs, excludePatterns };
}

export function isPackageMinReleaseAgeExcluded(packageName: string, policy: MinReleaseAgePolicy): boolean {
	return policy.excludePatterns.some((pattern) => matchesExcludePattern(packageName, pattern));
}

function readNpmrc(tree: Tree): Record<string, string[]> {
	if (!tree.exists('.npmrc')) {
		return {};
	}

	const content = tree.read('.npmrc', 'utf-8') ?? '';
	const values: Record<string, string[]> = {};

	for (const rawLine of content.split('\n')) {
		const line = rawLine.split('#')[0]?.trim();
		if (!line) {
			continue;
		}

		const match = line.match(/^([^=]+)=(.*)$/);
		if (!match) {
			continue;
		}

		const key = match[1].trim();
		let value = match[2].trim();
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1);
		}

		values[key] ??= [];
		values[key].push(value);
	}

	return values;
}

function firstNpmrcValue(npmrc: Record<string, string[]>, key: string): string | undefined {
	return npmrc[key]?.[0];
}

function addNpmMinReleaseAge(npmrc: Record<string, string[]>, ageCandidatesMs: number[]): void {
	const days = parsePositiveNumber(firstNpmrcValue(npmrc, 'min-release-age'));
	if (days !== null) {
		ageCandidatesMs.push(days * MS_PER_DAY);
	}

	const envDays = parsePositiveNumber(process.env.npm_config_min_release_age);
	if (envDays !== null) {
		ageCandidatesMs.push(envDays * MS_PER_DAY);
	}
}

function addPnpmNpmrcMinReleaseAge(npmrc: Record<string, string[]>, ageCandidatesMs: number[]): void {
	const minutes = parsePositiveNumber(firstNpmrcValue(npmrc, 'minimum-release-age'));
	if (minutes !== null) {
		ageCandidatesMs.push(minutes * MS_PER_MINUTE);
	}
}

function collectNpmExcludePatterns(npmrc: Record<string, string[]>, excludePatterns: string[]): void {
	for (const [key, entries] of Object.entries(npmrc)) {
		if (key === 'min-release-age-exclude' || key === 'min-release-age-exclude[]') {
			excludePatterns.push(...entries);
		}
	}
}

function addPnpmWorkspacePolicy(tree: Tree, ageCandidatesMs: number[], excludePatterns: string[]): void {
	if (!tree.exists('pnpm-workspace.yaml')) {
		return;
	}

	const content = tree.read('pnpm-workspace.yaml', 'utf-8') ?? '';
	const minimumReleaseAge = parseYamlScalarNumber(content, 'minimumReleaseAge');
	if (minimumReleaseAge !== null) {
		ageCandidatesMs.push(minimumReleaseAge * MS_PER_MINUTE);
	}

	excludePatterns.push(...parseYamlStringList(content, 'minimumReleaseAgeExclude'));

	const envMinutes = parsePositiveNumber(process.env.PNPM_CONFIG_MINIMUM_RELEASE_AGE);
	if (envMinutes !== null) {
		ageCandidatesMs.push(envMinutes * MS_PER_MINUTE);
	}
}

function addPnpmPackageJsonPolicy(tree: Tree, ageCandidatesMs: number[], excludePatterns: string[]): void {
	if (!tree.exists('package.json')) {
		return;
	}

	const packageJson = readJson(tree, 'package.json') as {
		pnpm?: { minimumReleaseAge?: number; minimumReleaseAgeExclude?: string[] };
	};

	const minimumReleaseAge = parsePositiveNumber(String(packageJson.pnpm?.minimumReleaseAge ?? ''));
	if (minimumReleaseAge !== null) {
		ageCandidatesMs.push(minimumReleaseAge * MS_PER_MINUTE);
	}

	if (packageJson.pnpm?.minimumReleaseAgeExclude) {
		excludePatterns.push(...packageJson.pnpm.minimumReleaseAgeExclude);
	}
}

function addEnvPolicies(ageCandidatesMs: number[]): void {
	// Covered in npm/pnpm-specific helpers; kept for symmetry with future bun/yarn settings.
	void ageCandidatesMs;
}

function parsePositiveNumber(value: string | undefined): number | null {
	if (!value) {
		return null;
	}

	const parsed = Number(value);
	if (!Number.isFinite(parsed) || parsed <= 0) {
		return null;
	}

	return parsed;
}

function parseYamlScalarNumber(content: string, key: string): number | null {
	const match = content.match(new RegExp(`^${key}:\\s*(\\d+)\\s*$`, 'm'));
	return match ? parsePositiveNumber(match[1]) : null;
}

function parseYamlStringList(content: string, key: string): string[] {
	const blockMatch = content.match(new RegExp(`^${key}:\\s*\\n((?:[ \\t]+-.*\\n?)+)`, 'm'));
	if (!blockMatch) {
		return [];
	}

	const items: string[] = [];
	for (const line of blockMatch[1].split('\n')) {
		const itemMatch = line.match(/^\s*-\s*(.+?)\s*$/);
		if (!itemMatch) {
			continue;
		}

		let value = itemMatch[1].trim();
		if (
			(value.startsWith('"') && value.endsWith('"')) ||
			(value.startsWith("'") && value.endsWith("'"))
		) {
			value = value.slice(1, -1);
		}

		items.push(value);
	}

	return items;
}

function matchesExcludePattern(packageName: string, pattern: string): boolean {
	let packagePattern = pattern;
	const versionSeparator = pattern.lastIndexOf('@');
	if (versionSeparator > 0) {
		packagePattern = pattern.slice(0, versionSeparator);
	}

	if (!packagePattern.includes('*') && !packagePattern.includes('?')) {
		return packageName === packagePattern;
	}

	const regex = new RegExp(`^${packagePattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/\?/g, '.')}$`);
	return regex.test(packageName);
}