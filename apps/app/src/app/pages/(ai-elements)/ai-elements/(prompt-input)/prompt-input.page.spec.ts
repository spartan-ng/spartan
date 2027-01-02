import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderDocsPage } from '../../../../shared/ai/testing';
import PromptInputPage from './prompt-input.page';

vi.mock(
	'../../../../shared/stackblitz/open-in-stackblitz-button',
	() => import('../../../../shared/ai/stackblitz-button.stub'),
);

describe('Prompt Input page', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('renders the demo, sections and install commands', async () => {
		const page = await renderDocsPage(PromptInputPage);

		expect(page.heading).toBe('Prompt Input');
		expect(page.sections).toEqual(['installation', 'usage', 'attachments', 'model-and-effort', 'keyboard', 'ai-sdk']);
		for (const component of ['input-group', 'attachment', 'dropdown-menu']) {
			expect(page.text).toContain(`@spartan-ng/cli:ui ${component}`);
		}
		expect(page.element.querySelector('spartan-prompt-input-preview')).not.toBeNull();
	});
});
