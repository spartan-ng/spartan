import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { glob } from 'tinyglobby';
import { describe, expect, it, vi } from 'vitest';
import { getPrerenderedRoutes } from '../../../utils/prerender-routes';
import { aiElements, sidenavItems } from '../../shared/components/navigation-items';

vi.mock('tinyglobby', () => ({ glob: vi.fn() }));

const root = join(__dirname, 'ai-elements');
const slugs = aiElements.map((element) => element.url.slice(1));
const folders = readdirSync(root, { withFileTypes: true })
	.filter((entry) => entry.isDirectory())
	.map((entry) => entry.name.replace(/[()]/g, ''));

/** The snippet key the generator derives from an example file name. */
const snippetKey = (file: string, slug: string) =>
	file
		.replace(/\.(preview|example)\.ts$/, '')
		.replace(new RegExp(`^${slug}-*`), '')
		.split(/--|-|\./)
		.filter(Boolean)
		.map((part, index) => (index === 0 ? part : part[0].toUpperCase() + part.slice(1)))
		.join('') || 'default';

describe('AI Elements section', () => {
	it('sits near the top of the side navigation, with an introduction and every pattern', () => {
		const index = sidenavItems.findIndex((item) => item.label === 'AI Elements');

		expect(index).toBe(1);
		expect(sidenavItems[index].url).toBe('/ai-elements');
		expect(sidenavItems[index].links.map((link) => link.url)).toEqual(['/', ...aiElements.map((link) => link.url)]);
	});

	it('lists every pattern folder in the navigation, in alphabetical order', () => {
		expect(slugs).toEqual([...folders].sort());
		expect(aiElements.every((element) => element.description.length > 0)).toBe(true);
	});

	it.each(slugs)('%s has a page and loads its own docs data', (slug) => {
		const folder = join(root, `(${slug})`);

		expect(existsSync(join(folder, `${slug}.page.ts`))).toBe(true);
		expect(readFileSync(join(folder, `${slug}.server.ts`), 'utf-8')).toContain(
			`loadComponentDocs('ai-elements-${slug}')`,
		);
	});

	it.each(slugs)('%s only shows code snippets that an example file generates', (slug) => {
		const folder = join(root, `(${slug})`);
		const generated = readdirSync(folder)
			.filter((file) => /\.(preview|example)\.ts$/.test(file))
			.map((file) => snippetKey(file, slug));
		const page = readFileSync(join(folder, `${slug}.page.ts`), 'utf-8');
		const used = [...page.matchAll(/_snippets\(\)\['([^']+)'\]/g)].map((match) => match[1]);

		expect(used.length).toBeGreaterThan(0);
		expect([...used].sort()).toEqual([...generated].sort());
	});

	it.each(slugs)('%s has a usage example that sets up everything its template uses', (slug) => {
		const source = readFileSync(join(root, `(${slug})`, `${slug}.preview.ts`), 'utf-8');
		const block = (name: string) => source.match(new RegExp(`export const ${name} = \\x60([^\\x60]*)\\x60`))![1];
		const imports = block('defaultImports');
		const skeleton = block('defaultSkeleton');
		const icons = [...skeleton.matchAll(/<ng-icon name="(\w+)"/g)].map((match) => match[1]);

		if (icons.length > 0) {
			expect(imports).toMatch(/imports: \[[^\]]*NgIcon/);
			for (const icon of icons) {
				expect(imports).toMatch(new RegExp(`provideIcons\\(\\{[^}]*\\b${icon}\\b`));
			}
		}
		for (const [, reference] of skeleton.matchAll(/(\w+)\.click\(\)/g)) {
			expect(skeleton).toContain(`#${reference}`);
		}
	});

	it('prerenders the section pages', async () => {
		vi.mocked(glob).mockResolvedValue([
			'apps/app/src/app/pages/(ai-elements)/ai-elements/index.page.ts',
			'apps/app/src/app/pages/(ai-elements)/ai-elements/(reasoning)/reasoning.page.ts',
			'apps/app/src/app/pages/(ai-elements)/ai-elements/[...not-found].page.ts',
		]);

		const routes = await getPrerenderedRoutes();

		expect(vi.mocked(glob).mock.calls[0][0]).toContain('apps/app/src/app/pages/[(]ai-elements[)]/**/*.page.ts');
		expect(routes).toEqual([
			{ route: '/ai-elements', staticData: true },
			{ route: '/ai-elements/reasoning', staticData: true },
		]);
	});
});
