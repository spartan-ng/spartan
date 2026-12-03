import { afterEach, describe, expect, it, vi } from 'vitest';
import { renderDocsPage } from '../../../../shared/ai/testing';
import MessagePage from './message.page';

vi.mock(
	'../../../../shared/stackblitz/open-in-stackblitz-button',
	() => import('../../../../shared/ai/stackblitz-button.stub'),
);
vi.mock('@spartan-ng/helm/tooltip', () => import('../../../../shared/ai/tooltip.stub'));

describe('Message page', () => {
	afterEach(() => vi.unstubAllGlobals());

	it('renders the demo, sections and install commands', async () => {
		const page = await renderDocsPage(MessagePage, {
			'ai-elements-message': { default: 'default code' },
			'ai-elements-markdown': { default: 'markdown code' },
		});

		expect(page.heading).toBe('Message');
		expect(page.sections).toEqual(['installation', 'usage', 'actions', 'markdown', 'ai-sdk']);
		for (const component of ['message', 'bubble', 'button', 'tooltip', 'code-block']) {
			expect(page.text).toContain(`@spartan-ng/cli:ui ${component}`);
		}
		expect(page.text).toContain('npm install marked remend');
		expect(page.text).toContain('markdown code');
		expect(page.links).toContain('/ai-elements/prompt-input');
		expect(page.element.querySelector('spartan-message-preview')).not.toBeNull();
	});
});
