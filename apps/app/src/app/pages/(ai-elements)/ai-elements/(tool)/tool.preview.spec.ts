import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountDemo } from '../../../../shared/ai/testing';
import { ToolApproval } from './tool--approval.preview';
import { ToolSheet } from './tool--sheet.preview';
import { ToolStates } from './tool--states.preview';
import { ToolPreview } from './tool.preview';

describe('Tool demos', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	describe('ToolPreview', () => {
		it('shows finished calls with only the failed one open', () => {
			const demo = mountDemo(ToolPreview);

			expect(demo.lines()).toEqual([
				{ title: 'Ran node --version', status: null },
				{ title: 'Ran npm --version', status: null },
				{ title: 'Failed to run pnpm --version', status: 'error' },
			]);
			expect(demo.expanded()).toEqual([false, false, true]);
			expect(demo.text()).toContain('command not found: pnpm');
		});

		it('follows each call from running to its output', async () => {
			const demo = mountDemo(ToolPreview);

			demo.click('Replay');
			await demo.advance(100);

			expect(demo.lines()).toEqual([{ title: 'Running node --version', status: 'running' }]);
			expect(demo.expanded()).toEqual([]);

			await demo.advance(10_000);

			expect(demo.lines().map((line) => line.status)).toEqual([null, null, 'error']);
			expect(demo.expanded()).toEqual([false, false, false]);
			expect(demo.text()).toContain('Node 24 and npm 11 are installed. pnpm is not.');
		});

		it('opens a call on request', () => {
			const demo = mountDemo(ToolPreview);

			demo.click('Ran node --version');

			expect(demo.expanded()).toEqual([true, false, true]);
		});
	});

	describe('ToolStates', () => {
		it('shows done, failed, denied and running calls', () => {
			const demo = mountDemo(ToolStates);

			expect(demo.lines()).toEqual([
				{ title: 'Ran git status --short', status: null },
				{ title: 'Failed to run pnpm dev', status: 'error' },
				{ title: 'Denied rm -rf dist', status: null },
				{ title: 'Running pnpm test', status: 'running' },
			]);
		});
	});

	describe('ToolSheet', () => {
		it('opens the file a call read in a sheet', async () => {
			const demo = mountDemo(ToolSheet);

			demo.click('Send message');
			await demo.advance(100);
			expect(demo.lines()).toEqual([{ title: 'Reading package.json', status: 'running' }]);

			await demo.advance(5000);
			expect(document.querySelector('hlm-sheet-content')).toBeNull();

			demo.click('Read package.json');
			await demo.advance(500);

			const sheet = document.querySelector('hlm-sheet-content');
			expect(sheet?.textContent).toContain('9 lines');
			expect(sheet?.textContent).toContain('"name": "acme-chat"');
		});

		it('resets once the script has run out', async () => {
			const demo = mountDemo(ToolSheet);

			demo.click('Send message');
			await demo.advance(5000);
			demo.click('Reset');

			expect(demo.lines()).toEqual([]);
			expect(demo.button('Send message')).toBeDefined();
		});
	});

	describe('ToolApproval', () => {
		it('asks before running and shows the result of an approval', async () => {
			const demo = mountDemo(ToolApproval);

			demo.click('Send message');
			await demo.advance(5000);
			expect(demo.text()).toContain('Run rm -rf dist?');

			demo.click('Approve');
			await demo.advance(5000);

			expect(demo.lines().at(-1)).toEqual({ title: 'Ran rm -rf dist', status: null });
			expect(demo.text()).toContain('Removed the dist folder.');
		});
	});
});
