import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderDocsPage } from '../../../../shared/ai/testing';
import SuggestionPage from './suggestion.page';

vi.mock(
	'../../../../shared/stackblitz/open-in-stackblitz-button',
	() => import('../../../../shared/ai/stackblitz-button.stub'),
);

describe('Suggestion page', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('renders the demo, sections and install commands', async () => {
		const page = await renderDocsPage(SuggestionPage);

		expect(page.heading).toBe('Suggestion');
		expect(page.sections).toEqual(['installation', 'usage', 'scrolling', 'ai-sdk']);
		expect(page.text).toContain('@spartan-ng/cli:ui button');
		expect(page.links).toContain('/ai-elements/prompt-input');
		expect(page.links).toContain('/documentation/scroll-fade');
		expect(page.element.querySelector('spartan-suggestion-preview')).not.toBeNull();
	});
});
