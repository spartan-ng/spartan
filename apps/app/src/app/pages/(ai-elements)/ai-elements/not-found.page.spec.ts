import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderDocsPage } from '../../../shared/ai/testing';
import AiElementsNotFoundPage from './[...not-found].page';

describe('AI Elements not found page', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('says the page does not exist and links back to the section', async () => {
		const page = await renderDocsPage(AiElementsNotFoundPage);

		expect(page.text).toContain('This page could not be found.');
		expect(page.text).not.toContain('Coming soon');
		expect(page.links).toContain('/ai-elements');
	});
});
