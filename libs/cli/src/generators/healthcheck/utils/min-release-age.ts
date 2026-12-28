import { readJson, type Tree } from '@nx/devkit';
import * as semver from 'semver';

export interface MinReleaseAgeRule {
	source: 'npm' | 'pnpm';
	minAgeMs: number;
	excludePatterns: string[];
}

export interface MinReleaseAgePolicy {
	minAgeMs: number | null;
	excludePatterns: string[];
	rules: MinReleaseAgeRule[];
}

const MS_PER_DAY = 24 * 60 * 60 * 1000;
const MS_PER_MINUTE = 60 * 1000;

export function getMinReleaseAgePolicy(tree: Tree): MinReleaseAgePolicy {
	const npmrc = readNpmrc(tree);
	const rules: MinReleaseAgeRule[] = [];

	const npmAgesMs: number[] = [];
	const npmExcludes: string[] = [];
	addNpmMinReleaseAge(npmrc, npmAgesMs);
	collectNpmExcludePatterns(npmrc, npmExcludes);
	if (npmAgesMs.length > 0) {
		rules.push({
			source: 'npm',
			minAgeMs: Math.max(...npmAgesMs),
			excludePatterns: npmExcludes,
		});
	}

	const pnpmAgesMs: number[] = [];
	const pnpmExcludes: string[] = [];
	addPnpmNpmrcMinReleaseAge(npmrc, pnpmAgesMs);
	addPnpmWorkspacePolicy(tree, pnpmAgesMs, pnpmExcludes);
	addPnpmPackageJsonPolicy(tree, pnpmAgesMs, pnpmExcludes);
	addPnpmEnvPolicy(pnpmAgesMs);
	if (pnpmAgesMs.length > 0) {
		rules.push({
			source: 'pnpm',
			minAgeMs: Math.max(...pnpmAgesMs),
			excludePatterns: pnpmExcludes,
		});
	}

	const excludePatterns = [...npmExcludes, ...pnpmExcludes];
	const minAgeMs = rules.length > 0 ? Math.max(...rules.map((r) => r.minAgeMs)) : null;

	return { minAgeMs, excludePatterns, rules };
}

/**
 * Returns true only when every active release-age rule unconditionally excludes
 * all versions of `packageName` (patterns pinned to specific versions do not
 * bypass the policy for other versions).
 */
export function isPackageMinReleaseAgeExcluded(packageName: string, policy: MinReleaseAgePolicy): boolean {
	if (policy.rules.length === 0) {
		return policy.excludePatterns.some((pattern) => matchesExcludePattern(packageName, undefined, pattern));
	}

	return policy.rules.every((rule) =>
		rule.excludePatterns.some((pattern) => matchesExcludePattern(packageName, undefined, pattern)),
	);
}

/**
 * Checks whether a specific candidate `(packageName, version)` with publish
 * timestamp `publishedAtMs` satisfies every active release-age rule.
 */
export function isVersionEligibleForReleaseAge(
	packageName: string,
	version: string,
	publishedAtMs: number | null,
	policy: MinReleaseAgePolicy,
	now = Date.now(),
): boolean {
	if (policy.rules.length === 0) {
		return true;
	}

	return policy.rules.every((rule) => {
		if (rule.excludePatterns.some((pattern) => matchesExcludePattern(packageName, version, pattern))) {
			return true;
		}
		if (publishedAtMs === null || !Number.isFinite(publishedAtMs)) {
			return false;
		}
		return now - publishedAtMs >= rule.minAgeMs;
	});
}

function readNpmrc(tree: Tree): Record<string, string[]> {
	if (!tree.exists('.npmrc')) {
		return {};
	}

	const content = tree.read('.npmrc', 'utf-8') ?? '';
	const values: Record<string, string[]> = {};

	for (const rawLine of content.split(/\r?\n/)) {
		const line = stripComment(rawLine).trim();
		if (!line) {
			continue;
		}

		const match = line.match(/^([^=]+)=(.*)$/);
		if (!match) {
			continue;
		}

		const key = match[1].trim();
		const value = unquote(match[2].trim());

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

function addPnpmEnvPolicy(ageCandidatesMs: number[]): void {
	const envMinutes = parsePositiveNumber(process.env.PNPM_CONFIG_MINIMUM_RELEASE_AGE);
	if (envMinutes !== null) {
		ageCandidatesMs.push(envMinutes * MS_PER_MINUTE);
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

function stripComment(line: string): string {
	let inSingle = false;
	let inDouble = false;
	for (let i = 0; i < line.length; i++) {
		const ch = line[i];
		if (ch === "'" && !inDouble) {
			inSingle = !inSingle;
		} else if (ch === '"' && !inSingle) {
			inDouble = !inDouble;
		} else if (ch === '#' && !inSingle && !inDouble && (i === 0 || /\s/.test(line[i - 1]))) {
			return line.slice(0, i);
		}
	}
	return line;
}

function unquote(value: string): string {
	if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
		return value.slice(1, -1);
	}
	return value;
}

function parseYamlScalarNumber(content: string, key: string): number | null {
	for (const rawLine of content.split(/\r?\n/)) {
		const line = stripComment(rawLine).trimEnd();
		const match = line.match(new RegExp(`^${key}:\\s*(.+?)\\s*$`));
		if (match) {
			return parsePositiveNumber(unquote(match[1].trim()));
		}
	}
	return null;
}

function parseYamlStringList(content: string, key: string): string[] {
	const lines = content.split(/\r?\n/);
	const keyRegex = new RegExp(`^${key}:\\s*(.*)$`);

	for (let i = 0; i < lines.length; i++) {
		const line = stripComment(lines[i]).trimEnd();
		const match = line.match(keyRegex);
		if (!match) {
			continue;
		}

		const inline = match[1].trim();
		if (inline.startsWith('[') && inline.endsWith(']')) {
			const inner = inline.slice(1, -1).trim();
			if (!inner) {
				return [];
			}
			return splitFlowItems(inner)
				.map((item) => unquote(item.trim()))
				.filter(Boolean);
		}

		const items: string[] = [];
		for (let j = i + 1; j < lines.length; j++) {
			const nextClean = stripComment(lines[j]).trimEnd();
			if (!nextClean.trim()) {
				continue;
			}
			const itemMatch = nextClean.match(/^[ \t]*-\s+(.+?)\s*$/);
			if (itemMatch) {
				items.push(unquote(itemMatch[1].trim()));
				continue;
			}
			// Stop at next top-level key
			if (/^\S/.test(nextClean)) {
				break;
			}
		}
		return items;
	}

	return [];
}

function splitFlowItems(inner: string): string[] {
	const out: string[] = [];
	let current = '';
	let inSingle = false;
	let inDouble = false;
	let braceDepth = 0;

	for (const ch of inner) {
		if (ch === "'" && !inDouble) {
			inSingle = !inSingle;
			current += ch;
		} else if (ch === '"' && !inSingle) {
			inDouble = !inDouble;
			current += ch;
		} else if (ch === '{' && !inSingle && !inDouble) {
			braceDepth++;
			current += ch;
		} else if (ch === '}' && !inSingle && !inDouble && braceDepth > 0) {
			braceDepth--;
			current += ch;
		} else if (ch === ',' && !inSingle && !inDouble && braceDepth === 0) {
			out.push(current);
			current = '';
		} else {
			current += ch;
		}
	}
	if (current.trim()) {
		out.push(current);
	}
	return out;
}

function expandBraces(pattern: string): string[] {
	const match = pattern.match(/\{([^{}]+)\}/);
	if (!match || match.index === undefined) {
		return [pattern];
	}
	const prefix = pattern.slice(0, match.index);
	const suffix = pattern.slice(match.index + match[0].length);
	const alternatives = match[1].split(',');
	return alternatives.flatMap((alt) => expandBraces(`${prefix}${alt}${suffix}`));
}

function matchesGlob(value: string, pattern: string): boolean {
	for (const expanded of expandBraces(pattern)) {
		if (!expanded.includes('*') && !expanded.includes('?')) {
			if (value === expanded) {
				return true;
			}
			continue;
		}
		const regex = new RegExp(
			`^${expanded
				.replace(/[.+^${}()|[\]\\]/g, '\\$&')
				.replace(/\*/g, '.*')
				.replace(/\?/g, '.')}$`,
		);
		if (regex.test(value)) {
			return true;
		}
	}
	return false;
}

function matchesExcludePattern(packageName: string, version: string | undefined, pattern: string): boolean {
	let packagePattern = pattern;
	let versionConstraint: string | undefined;

	const versionSeparator = pattern.lastIndexOf('@');
	if (versionSeparator > 0) {
		packagePattern = pattern.slice(0, versionSeparator);
		versionConstraint = pattern.slice(versionSeparator + 1).trim();
	}

	if (!matchesGlob(packageName, packagePattern)) {
		return false;
	}

	if (!versionConstraint) {
		return true;
	}

	// A version-constrained exclusion never exempts the package as a whole.
	if (!version) {
		return false;
	}

	return version === versionConstraint || semver.satisfies(version, versionConstraint, { includePrerelease: true });
}
