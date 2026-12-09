import { type Tree, writeJson } from '@nx/devkit';
import { createTreeWithEmptyWorkspace } from '@nx/devkit/testing';
import { getMinReleaseAgePolicy, isPackageMinReleaseAgeExcluded } from './min-release-age';

describe('min-release-age policy', () => {
	let tree: Tree;

	beforeEach(() => {
		tree = createTreeWithEmptyWorkspace();
	});

	afterEach(() => {
		vi.unstubAllEnvs();
	});

	it('returns null when no release-age policy is configured', () => {
		expect(getMinReleaseAgePolicy(tree)).toEqual({ minAgeMs: null, excludePatterns: [] });
	});

	it('reads npm min-release-age from .npmrc in days', () => {
		tree.write('.npmrc', 'min-release-age=7\n');

		expect(getMinReleaseAgePolicy(tree).minAgeMs).toBe(7 * 24 * 60 * 60 * 1000);
	});

	it('reads pnpm minimumReleaseAge from pnpm-workspace.yaml in minutes', () => {
		tree.write('pnpm-workspace.yaml', 'packages:\n  - packages/*\nminimumReleaseAge: 1440\n');

		expect(getMinReleaseAgePolicy(tree).minAgeMs).toBe(1440 * 60 * 1000);
	});

	it('uses the strictest configured age window', () => {
		tree.write('.npmrc', 'min-release-age=3\n');
		tree.write('pnpm-workspace.yaml', 'minimumReleaseAge: 10080\n');

		expect(getMinReleaseAgePolicy(tree).minAgeMs).toBe(7 * 24 * 60 * 60 * 1000);
	});

	it('matches npm and pnpm exclude patterns', () => {
		tree.write('.npmrc', 'min-release-age-exclude[]=@myorg/*\n');
		tree.write('pnpm-workspace.yaml', 'minimumReleaseAgeExclude:\n  - webpack\n');

		const policy = getMinReleaseAgePolicy(tree);
		expect(isPackageMinReleaseAgeExcluded('@myorg/shared', policy)).toBe(true);
		expect(isPackageMinReleaseAgeExcluded('webpack', policy)).toBe(true);
		expect(isPackageMinReleaseAgeExcluded('react', policy)).toBe(false);
	});

	it('reads pnpm overrides from package.json', () => {
		writeJson(tree, 'package.json', {
			pnpm: {
				minimumReleaseAge: 2880,
				minimumReleaseAgeExclude: ['@spartan-ng/*'],
			},
		});

		const policy = getMinReleaseAgePolicy(tree);
		expect(policy.minAgeMs).toBe(2880 * 60 * 1000);
		expect(isPackageMinReleaseAgeExcluded('@spartan-ng/brain', policy)).toBe(true);
	});
});
