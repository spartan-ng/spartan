import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountDemo } from '../../../../shared/ai/testing';
import { ReasoningDuration } from './reasoning--duration.preview';
import { ReasoningPreview } from './reasoning.preview';

describe('ReasoningPreview', () => {
	beforeEach(() => vi.useFakeTimers());
	afterEach(() => vi.useRealTimers());

	it('starts with the finished transcript and its thought open', () => {
		const demo = mountDemo(ReasoningPreview);

		expect(demo.text()).toContain('Why is the checkout deploy so slow?');
		expect(demo.text()).toContain('Image optimization is the bottleneck.');
		expect(demo.lines()).toEqual([{ title: 'Thought for 5s', status: null }]);
		expect(demo.expanded()).toEqual([true]);
	});

	it('opens while the agent thinks and closes once it is done', async () => {
		const demo = mountDemo(ReasoningPreview);

		demo.click('Replay');
		await demo.advance(200);

		expect(demo.lines()).toEqual([{ title: 'Thinking', status: 'running' }]);
		expect(demo.expanded()).toEqual([true]);
		expect(demo.button('Replay')).toBeUndefined();

		await demo.advance(10_000);

		expect(demo.lines()).toEqual([{ title: 'Thought for 5s', status: null }]);
		expect(demo.expanded()).toEqual([false]);
		expect(demo.button('Replay')).toBeDefined();
	});

	it('keeps the choice of the person over the streaming state', async () => {
		const demo = mountDemo(ReasoningPreview);

		demo.click('Replay');
		await demo.advance(200);
		demo.click('Thinking');
		expect(demo.expanded()).toEqual([false]);

		await demo.advance(200);
		expect(demo.expanded()).toEqual([false]);

		await demo.advance(10_000);
		demo.click('Thought for 5s');
		expect(demo.expanded()).toEqual([true]);
	});
});

describe('ReasoningDuration', () => {
	it('shows how long the agent thought and expands on request', () => {
		const demo = mountDemo(ReasoningDuration);

		expect(demo.element.querySelector('[data-slot="trace-description"]')?.textContent).toContain('12s');
		expect(demo.expanded()).toEqual([false]);

		demo.element.querySelector<HTMLButtonElement>('[data-slot="trace-collapsible-trigger"]')!.click();
		demo.fixture.detectChanges();

		expect(demo.expanded()).toEqual([true]);
	});
});
