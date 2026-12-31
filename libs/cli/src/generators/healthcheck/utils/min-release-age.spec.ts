import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import {
	getMinReleaseAgePolicy,
	isPackageMinReleaseAgeExcluded,
	isVersionEligibleForReleaseAge,
} from './min-release-age';

const DAY_MS = 24 * 60 * 60 * 1000;

describe('min-release-age policy', () => {
	let tree: Tree;

	beforeEach(() => {
		vi.stubEnv('npm_config_min_release_age', '');
		vi.stubEnv('PNPM_CONFIG_MINIMUM_RELEASE_AGE', '');
		tree = createTreeWithEmptyWorkspace();
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it('returns null when no release-age policy is configured', () => {
		expect(getMinReleaseAgePolicy(tree)).toEqual({ minAgeMs: null, excludePatterns: [], rules: [] });
	});

	it('reads npm min-release-age from .npmrc in days', () => {
		tree.write('.npmrc', 'min-release-age=7\n');

		expect(getMinReleaseAgePolicy(tree).minAgeMs).toBe(7 * DAY_MS);
	});

	it('reads pnpm minimumReleaseAge from pnpm-workspace.yaml with inline comments', () => {
		tree.write('pnpm-workspace.yaml', 'packages:\n  - packages/*\nminimumReleaseAge: 1440 # one day\n');

		expect(getMinReleaseAgePolicy(tree).minAgeMs).toBe(DAY_MS);
	});

	it('parses indentless and flow YAML exclusion sequences', () => {
		tree.write(
			'pnpm-workspace.yaml',
			"minimumReleaseAge: 1440\nminimumReleaseAgeExclude:\n- '@spartan-ng/brain' # comment\n- webpack\n",
		);
		const blockPolicy = getMinReleaseAgePolicy(tree);
		expect(isPackageMinReleaseAgeExcluded('@spartan-ng/brain', blockPolicy)).toBe(true);
		expect(isPackageMinReleaseAgeExcluded('webpack', blockPolicy)).toBe(true);

		tree.write(
			'pnpm-workspace.yaml',
			"minimumReleaseAge: 1440\nminimumReleaseAgeExclude: ['@spartan-ng/{brain,cli}', 'lodash']\n",
		);
		const flowPolicy = getMinReleaseAgePolicy(tree);
		expect(isPackageMinReleaseAgeExcluded('@spartan-ng/brain', flowPolicy)).toBe(true);
		expect(isPackageMinReleaseAgeExcluded('@spartan-ng/cli', flowPolicy)).toBe(true);
		expect(isPackageMinReleaseAgeExcluded('lodash', flowPolicy)).toBe(true);
		expect(isPackageMinReleaseAgeExcluded('react', flowPolicy)).toBe(false);
	});

	it('uses the strictest configured age window and keeps npm/pnpm exclusions isolated', () => {
		tree.write('.npmrc', 'min-release-age=3\nmin-release-age-exclude[]=@spartan-ng/*\n');
		tree.write('pnpm-workspace.yaml', 'minimumReleaseAge: 10080\n');

		const policy = getMinReleaseAgePolicy(tree);
		expect(policy.minAgeMs).toBe(7 * DAY_MS);
		// npm exclusion must not bypass pnpm's 7-day release-age rule.
		expect(isPackageMinReleaseAgeExcluded('@spartan-ng/brain', policy)).toBe(false);
		const now = Date.now();
		expect(isVersionEligibleForReleaseAge('@spartan-ng/brain', '1.0.0', now - 2 * DAY_MS, policy, now)).toBe(false);
		expect(isVersionEligibleForReleaseAge('@spartan-ng/brain', '1.0.0', now - 8 * DAY_MS, policy, now)).toBe(true);
	});

	it('retains version constraints on pnpm exclude patterns', () => {
		tree.write(
			'pnpm-workspace.yaml',
			"minimumReleaseAge: 10080\nminimumReleaseAgeExclude:\n  - '@spartan-ng/brain@1.0.0'\n",
		);

		const policy = getMinReleaseAgePolicy(tree);
		expect(isPackageMinReleaseAgeExcluded('@spartan-ng/brain', policy)).toBe(false);
		const now = Date.now();
		expect(isVersionEligibleForReleaseAge('@spartan-ng/brain', '1.0.0', now - 1000, policy, now)).toBe(true);
		expect(isVersionEligibleForReleaseAge('@spartan-ng/brain', '2.0.0', now - 1000, policy, now)).toBe(false);
	});

	it('reads pnpm overrides from package.json', () => {
		writeJson(tree, 'package.json', {
			pnpm: {
				minimumReleaseAge: 2880,
				minimumReleaseAgeExclude: ['@spartan-ng/*'],
			},
		});

		const policy = getMinReleaseAgePolicy(tree);
		expect(policy.minAgeMs).toBe(2 * DAY_MS);
		expect(isPackageMinReleaseAgeExcluded('@spartan-ng/brain', policy)).toBe(true);
	});
});
