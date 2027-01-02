import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderDocsPage } from '../../../../shared/ai/testing';
import ConfirmationPage from './confirmation.page';

vi.mock(
	'../../../../shared/stackblitz/open-in-stackblitz-button',
	() => import('../../../../shared/ai/stackblitz-button.stub'),
);

describe('Confirmation page', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('renders the demo, sections and install commands', async () => {
		const page = await renderDocsPage(ConfirmationPage);

		expect(page.heading).toBe('Confirmation');
		expect(page.sections).toEqual(['installation', 'usage', 'ai-sdk']);
		expect(page.text).toContain('@spartan-ng/cli:ui item');
		expect(page.text).toContain('@spartan-ng/cli:ui button');
		expect(page.links).toContain('/ai-elements/tool');
		expect(page.element.querySelector('spartan-confirmation-preview')).not.toBeNull();
	});
});
