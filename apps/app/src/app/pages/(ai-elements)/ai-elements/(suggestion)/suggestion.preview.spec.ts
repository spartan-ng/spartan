import { describe, expect, it } from 'vitest';
import { mountDemo } from '../../../../shared/ai/testing';
import { SuggestionPreview } from './suggestion.preview';

describe('SuggestionPreview', () => {
	const setup = () => {
		const demo = mountDemo(SuggestionPreview);
		const textarea = demo.element.querySelector('textarea')!;
		const row = () => demo.element.querySelector('.scroll-fade-x')!;
		const suggestions = () => Array.from(row().querySelectorAll('button'));
		const bubble = () => demo.element.querySelector('[data-slot="bubble-content"]')?.textContent?.trim();
		const reply = () =>
			demo.element.querySelector('[data-slot="message"]:not([data-align="end"]) p')?.textContent?.trim();
		const send = () => demo.element.querySelector<HTMLButtonElement>('button[aria-label="Send"]')!;

		const type = (value: string) => {
			textarea.value = value;
			textarea.dispatchEvent(new Event('input', { bubbles: true }));
			demo.fixture.detectChanges();
		};
		const pressEnter = (init: KeyboardEventInit = {}) => {
			const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init });
			textarea.dispatchEvent(event);
			demo.fixture.detectChanges();
			return event;
		};

		return { ...demo, textarea, row, suggestions, bubble, reply, send, type, pressEnter };
	};

	it('shows the row of suggestions and no conversation yet', () => {
		const demo = setup();

		expect(demo.suggestions().map((button) => button.textContent?.trim())).toEqual([
			'Add a dark mode toggle',
			'Fix the failing build',
			'Write tests for the form',
			'Upgrade to Angular 21',
			'Add a loading state',
			'Find unused dependencies',
		]);
		expect(demo.bubble()).toBeUndefined();
	});

	it('scrolls sideways and keeps each label on one line', () => {
		const demo = setup();

		expect(demo.row().classList).toContain('overflow-x-auto');
		expect(demo.row().classList).toContain('no-scrollbar');
		expect(demo.suggestions().every((button) => button.classList.contains('shrink-0'))).toBe(true);
	});

	it('sends the label of a suggestion and shows its reply', () => {
		const demo = setup();

		demo.click('Fix the failing build');

		expect(demo.bubble()).toBe('Fix the failing build');
		expect(demo.reply()).toContain('missing import');
	});

	it('answers each suggestion with its own reply', () => {
		const demo = setup();

		for (const button of demo.suggestions()) {
			button.click();
			demo.fixture.detectChanges();

			expect(demo.bubble()).toBe(button.textContent?.trim());
			expect(demo.reply()).not.toContain('only knows the suggestions');
		}
	});

	it('replaces the turn when another suggestion is picked', () => {
		const demo = setup();

		demo.click('Add a loading state');
		demo.click('Find unused dependencies');

		expect(demo.element.querySelectorAll('[data-slot="bubble-content"]')).toHaveLength(1);
		expect(demo.bubble()).toBe('Find unused dependencies');
	});

	it('keeps what the person was typing when a suggestion is picked', () => {
		const demo = setup();
		demo.type('Refactor the header');

		demo.click('Add a loading state');

		expect(demo.textarea.value).toBe('Refactor the header');
		expect(demo.send().disabled).toBe(false);
	});

	it('does not send an empty or blank message', () => {
		const demo = setup();

		expect(demo.send().disabled).toBe(true);

		demo.type('   ');
		demo.pressEnter();

		expect(demo.send().disabled).toBe(true);
		expect(demo.bubble()).toBeUndefined();
	});

	it('sends typed text with the button, replies that it only knows the suggestions and clears the field', () => {
		const demo = setup();
		demo.type('  Refactor the header  ');

		demo.send().click();
		demo.fixture.detectChanges();

		expect(demo.bubble()).toBe('Refactor the header');
		expect(demo.reply()).toBe('This demo only knows the suggestions. Pick one.');
		expect(demo.textarea.value).toBe('');
	});

	it('sends on Enter, but not on Shift+Enter or while an IME is composing', () => {
		const demo = setup();
		demo.type('Add a loading state');

		expect(demo.pressEnter({ shiftKey: true }).defaultPrevented).toBe(false);
		expect(demo.pressEnter({ isComposing: true }).defaultPrevented).toBe(false);
		expect(demo.bubble()).toBeUndefined();

		expect(demo.pressEnter().defaultPrevented).toBe(true);
		expect(demo.bubble()).toBe('Add a loading state');
		expect(demo.reply()).toContain('skeleton');
	});

	it('gives the field and the buttons accessible names', () => {
		const demo = setup();

		expect(demo.textarea.getAttribute('aria-label')).toBe('Message');
		expect(demo.button('Send')).toBeDefined();
		expect(demo.button('Attach files')).toBeDefined();
	});
});
