import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderDocsPage } from '../../../../shared/ai/testing';
import ChatPage from './chat.page';

vi.mock(
	'../../../../shared/stackblitz/open-in-stackblitz-button',
	() => import('../../../../shared/ai/stackblitz-button.stub'),
);
vi.mock('@spartan-ng/helm/tooltip', () => import('../../../../shared/ai/tooltip.stub'));

describe('Chat page', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('renders the demo, sections and install commands', async () => {
		const page = await renderDocsPage(ChatPage);

		expect(page.heading).toBe('Chat');
		expect(page.sections).toEqual(['installation', 'usage', 'ai-sdk']);
		for (const component of ['message-scroller', 'message', 'bubble', 'input-group']) {
			expect(page.text).toContain(`@spartan-ng/cli:ui ${component}`);
		}
		expect(page.links).toContain('/ai-elements/message');
		expect(page.links).toContain('/components/message-scroller');
		expect(page.element.querySelector('spartan-chat-preview')).not.toBeNull();
	});
});
