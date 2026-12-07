import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderDocsPage } from '../../../../shared/ai/testing';
import ToolPage from './tool.page';

vi.mock(
	'../../../../shared/stackblitz/open-in-stackblitz-button',
	() => import('../../../../shared/ai/stackblitz-button.stub'),
);

describe('Tool page', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('renders the demos, sections, install commands and state table', async () => {
		const page = await renderDocsPage(ToolPage);

		expect(page.heading).toBe('Tool');
		expect(page.sections).toEqual(['installation', 'usage', 'states', 'output-in-a-sheet', 'approval']);
		expect(page.text).toContain('@spartan-ng/cli:ui trace');
		expect(page.text).toContain('@spartan-ng/cli:ui code-block');
		expect(page.element.querySelectorAll('table tbody tr')).toHaveLength(7);
		for (const demo of ['preview', 'states', 'sheet', 'approval']) {
			expect(page.element.querySelector(`spartan-tool-${demo}`)).not.toBeNull();
		}
	});
});
