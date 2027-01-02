import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderDocsPage } from '../../../shared/ai/testing';
import { aiElements } from '../../../shared/components/navigation-items';
import AiElementsIndexPage from './index.page';

describe('AI Elements introduction page', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('introduces the section and links every pattern', async () => {
		const page = await renderDocsPage(AiElementsIndexPage);

		expect(page.heading).toBe('AI Elements');
		expect(page.links).toContain('/components/trace');
		for (const element of aiElements) {
			expect(page.links).toContain(`/ai-elements${element.url}`);
			expect(page.text).toContain(element.description);
		}
	});
});
