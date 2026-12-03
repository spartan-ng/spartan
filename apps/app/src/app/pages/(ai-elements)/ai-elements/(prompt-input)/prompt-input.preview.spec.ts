import { describe, expect, it } from 'vitest';
import { mountDemo } from '../../../../shared/ai/testing';
import { PromptInputPreview } from './prompt-input.preview';

describe('PromptInputPreview', () => {
	const setup = () => {
		const demo = mountDemo(PromptInputPreview);
		const textarea = demo.element.querySelector('textarea')!;
		const fileInput = demo.element.querySelector<HTMLInputElement>('input[type="file"]')!;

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

		const attach = (...names: string[]) => {
			const files = names.map((name) => new File(['content'], name));
			Object.defineProperty(fileInput, 'files', { configurable: true, value: files });
			fileInput.dispatchEvent(new Event('change', { bubbles: true }));
			demo.fixture.detectChanges();
		};

		const attachments = () =>
			Array.from(demo.element.querySelectorAll('[data-slot="attachment-title"]')).map((title) =>
				title.textContent?.trim(),
			);

		return { ...demo, textarea, fileInput, type, pressEnter, attach, attachments };
	};

	const menuItems = () => Array.from(document.querySelectorAll<HTMLElement>('[role="menuitemradio"]'));

	it('only enables Send once there is text', () => {
		const demo = setup();
		expect(demo.button('Send')?.disabled).toBe(true);

		demo.type('   ');
		expect(demo.button('Send')?.disabled).toBe(true);

		demo.type('Rename the service');
		expect(demo.button('Send')?.disabled).toBe(false);
	});

	it('sends on Enter and clears the text and attachments', () => {
		const demo = setup();
		demo.type('Rename the service');
		demo.attach('app.ts');

		const event = demo.pressEnter();

		expect(event.defaultPrevented).toBe(true);
		expect(demo.textarea.value).toBe('');
		expect(demo.attachments()).toEqual([]);
	});

	it('does not send on Enter when there is no text', () => {
		const demo = setup();
		demo.attach('app.ts');

		demo.pressEnter();

		expect(demo.attachments()).toEqual(['app.ts']);
	});

	it.each([
		['Shift+Enter', { shiftKey: true }],
		['Enter while an input method is composing', { isComposing: true }],
	])('leaves %s to the textarea', (_, init) => {
		const demo = setup();
		demo.type('Rename the service');

		const event = demo.pressEnter(init);

		expect(event.defaultPrevented).toBe(false);
		expect(demo.textarea.value).toBe('Rename the service');
	});

	it('sends with the Send button', () => {
		const demo = setup();
		demo.type('Rename the service');

		demo.click('Send');

		expect(demo.textarea.value).toBe('');
	});

	it('opens the file picker from the attach button without sending', () => {
		const demo = setup();
		let opened = 0;
		demo.fileInput.click = () => void opened++;
		demo.type('Rename the service');

		demo.click('Attach files');

		expect(opened).toBe(1);
		expect(demo.textarea.value).toBe('Rename the service');
	});

	it('adds attachments across selections and removes one without sending', () => {
		const demo = setup();
		demo.type('Rename the service');

		demo.attach('app.ts');
		demo.attach('notes.md');
		expect(demo.attachments()).toEqual(['app.ts', 'notes.md']);

		demo.click('Remove app.ts');

		expect(demo.attachments()).toEqual(['notes.md']);
		expect(demo.textarea.value).toBe('Rename the service');
	});

	it.each([
		['Model: GPT-5', 'Claude Haiku 4.5', 'Model: Claude Haiku 4.5'],
		['Effort: Medium', 'High', 'Effort: High'],
	])('changes the choice of "%s" and closes the menu', async (trigger, choice, expected) => {
		const demo = setup();

		demo.click(trigger);
		await demo.fixture.whenStable();
		menuItems()
			.find((item) => item.textContent?.trim() === choice)!
			.click();
		demo.fixture.detectChanges();
		await demo.fixture.whenStable();

		expect(demo.button(expected)).toBeDefined();
		expect(menuItems()).toEqual([]);
	});
});
