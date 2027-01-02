import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountDemo } from '../../../../shared/ai/testing';
import { ConfirmationPreview } from './confirmation.preview';

describe('ConfirmationPreview', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	const askForApproval = async () => {
		const demo = mountDemo(ConfirmationPreview);
		demo.click('Send message');
		await demo.advance(5000);
		return demo;
	};

	it('starts empty', () => {
		const demo = mountDemo(ConfirmationPreview);

		expect(demo.text()).toBe('Send message');
	});

	it('asks for a yes or no before the command runs', async () => {
		const demo = await askForApproval();

		expect(demo.element.querySelector('[data-slot="item"]')?.textContent).toContain('Run rm -rf dist?');
		expect(demo.button('Approve')).toBeDefined();
		expect(demo.button('Deny')).toBeDefined();
		expect(demo.lines()).toEqual([{ title: 'Thought', status: null }]);
	});

	it('runs an approved command and replaces the question with a line', async () => {
		const demo = await askForApproval();

		demo.click('Approve');
		await demo.advance(5000);

		expect(demo.element.querySelector('[data-slot="item"]')).toBeNull();
		expect(demo.lines().at(-1)).toEqual({ title: 'Ran rm -rf dist', status: null });
		expect(demo.text()).toContain('Removed the dist folder.');
	});

	it('does not run a denied command', async () => {
		const demo = await askForApproval();

		demo.click('Deny');
		await demo.advance(5000);

		expect(demo.lines().at(-1)).toEqual({ title: 'Denied rm -rf dist', status: null });
		expect(demo.text()).toContain('Okay, I left the dist folder in place.');
		expect(demo.text()).not.toContain('Removed the dist folder.');
	});

	it('can be reset and asked again', async () => {
		const demo = await askForApproval();
		demo.click('Approve');
		await demo.advance(5000);

		demo.click('Reset');
		expect(demo.text()).toBe('Send message');

		demo.click('Send message');
		await demo.advance(5000);
		expect(demo.button('Approve')).toBeDefined();
	});
});
