import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderDocsPage } from '../../../../shared/ai/testing';
import ReasoningPage from './reasoning.page';

vi.mock(
	'../../../../shared/stackblitz/open-in-stackblitz-button',
	() => import('../../../../shared/ai/stackblitz-button.stub'),
);

describe('Reasoning page', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('renders the demos, sections and install command', async () => {
		const page = await renderDocsPage(ReasoningPage);

		expect(page.heading).toBe('Reasoning');
		expect(page.sections).toEqual(['installation', 'usage', 'duration', 'ai-sdk', 'api-reference']);
		expect(page.text).toContain('@spartan-ng/cli:ui trace');
		expect(page.element.querySelector('spartan-reasoning-preview')).not.toBeNull();
	});
});
