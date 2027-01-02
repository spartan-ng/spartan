import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountDemo, stubBrowserApis } from '../../../../shared/ai/testing';
import { ChatPreview } from './chat.preview';

vi.mock('@spartan-ng/helm/tooltip', () => import('../../../../shared/ai/tooltip.stub'));

const FIRST = 'Add a dark mode toggle to the settings page.';
const SECOND = 'Make it follow the system setting by default.';
const THIRD = 'Run the build before I ship it.';

describe('ChatPreview', () => {
	beforeEach(() => {
		vi.useFakeTimers();
		stubBrowserApis();
	});
	afterEach(() => {
		vi.useRealTimers();
		vi.unstubAllGlobals();
	});

	const setup = () => {
		const demo = mountDemo(ChatPreview);
		const textarea = demo.element.querySelector('textarea')!;
		const send = () => demo.element.querySelector<HTMLButtonElement>('button[aria-label="Send"]')!;
		const reset = () => demo.element.querySelector<HTMLButtonElement>('button[aria-label="Reset conversation"]')!;
		const bubbles = () =>
			Array.from(demo.element.querySelectorAll('[data-slot="bubble-content"]')).map((bubble) =>
				bubble.textContent?.trim(),
			);
		const replies = () => Array.from(demo.element.querySelectorAll('spartan-markdown'));
		const busy = () => demo.element.querySelector('[data-slot="message-scroller-content"]')?.getAttribute('aria-busy');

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
		/** Sends the field and lets the whole reply stream. */
		const sendAndFinish = async () => {
			send().click();
			demo.fixture.detectChanges();
			await demo.advance(15000);
		};

		const fileInput = demo.element.querySelector<HTMLInputElement>('input[type="file"]')!;
		const attach = (...names: string[]) => {
			Object.defineProperty(fileInput, 'files', {
				configurable: true,
				value: names.map((name) => new File(['x'], name)),
			});
			fileInput.dispatchEvent(new Event('change', { bubbles: true }));
			demo.fixture.detectChanges();
		};
		const chips = () =>
			Array.from(demo.element.querySelectorAll('[data-slot="attachment-title"]')).map((title) =>
				title.textContent?.trim(),
			);
		const menuItems = () =>
			Array.from(document.querySelectorAll<HTMLElement>('[role="menuitem"],[role="menuitemcheckbox"]'));
		const openMenu = async () => {
			demo.click('Attach');
			await demo.fixture.whenStable();
		};
		const choose = async (label: string) => {
			await openMenu();
			menuItems()
				.find((item) => item.textContent?.trim() === label)!
				.click();
			demo.fixture.detectChanges();
			await demo.fixture.whenStable();
		};

		return {
			...demo,
			textarea,
			fileInput,
			attach,
			chips,
			menuItems,
			openMenu,
			choose,
			send,
			reset,
			bubbles,
			replies,
			busy,
			type,
			pressEnter,
			sendAndFinish,
		};
	};

	it('starts with an empty state and the first message ready in the field', () => {
		const demo = setup();

		expect(demo.text()).toContain('What should we build?');
		expect(demo.element.querySelector('[data-slot="message-scroller"]')).toBeNull();
		expect(demo.textarea.value).toBe(FIRST);
		expect(demo.send().disabled).toBe(false);
	});

	it('streams the reply: thinking, a command, then Markdown with a code block', async () => {
		const demo = setup();

		demo.send().click();
		demo.fixture.detectChanges();

		expect(demo.bubbles()).toEqual([FIRST]);
		expect(demo.busy()).toBe('true');

		await demo.advance(700);
		expect(demo.lines()).toEqual([{ title: 'Thinking', status: 'running' }]);

		await demo.advance(15000);

		expect(demo.lines()).toEqual([
			{ title: 'Thought', status: null },
			{ title: 'Ran rg -l ThemeService src', status: null },
		]);
		expect(demo.replies()).toHaveLength(1);
		expect(demo.replies()[0].querySelector('strong')?.textContent).toBe('Changes');
		expect(demo.replies()[0].querySelector('[data-slot="code-block-content"]')?.textContent).toContain('ThemeService');
		expect(demo.busy()).toBeNull();
	});

	it('cannot send or reset while the reply streams', async () => {
		const demo = setup();

		demo.send().click();
		demo.fixture.detectChanges();
		await demo.advance(1000);

		expect(demo.send().disabled).toBe(true);
		expect(demo.reset().disabled).toBe(true);

		demo.pressEnter();
		demo.reset().click();
		demo.fixture.detectChanges();

		expect(demo.bubbles()).toEqual([FIRST]);

		await demo.advance(15000);

		expect(demo.reset().disabled).toBe(false);
	});

	it('moves through the script, one message per send, and ends with an empty field', async () => {
		const demo = setup();

		await demo.sendAndFinish();
		expect(demo.textarea.value).toBe(SECOND);

		await demo.sendAndFinish();
		expect(demo.textarea.value).toBe(THIRD);

		await demo.sendAndFinish();

		expect(demo.bubbles()).toEqual([FIRST, SECOND, THIRD]);
		expect(demo.replies()).toHaveLength(3);
		expect(demo.textarea.value).toBe('');
		expect(demo.send().disabled).toBe(true);
	});

	it('answers typed text with the fallback and keeps the script where it was', async () => {
		const demo = setup();
		demo.type('Something else');

		await demo.sendAndFinish();

		expect(demo.bubbles()).toEqual(['Something else']);
		expect(demo.replies()[0].textContent).toContain('This demo only knows the scripted turns.');
		expect(demo.textarea.value).toBe(FIRST);
	});

	describe('attach', () => {
		it('has an Attach button that opens a menu with files and tools, without sending', async () => {
			const demo = setup();

			await demo.openMenu();

			expect(demo.menuItems().map((item) => item.textContent?.trim())).toEqual([
				'Add files',
				'Web search',
				'Deep research',
				'Run commands',
			]);
			expect(demo.bubbles()).toEqual([]);
		});

		it('opens the file picker from Add files and closes the menu', async () => {
			const demo = setup();
			let opened = 0;
			demo.fileInput.click = () => void opened++;

			await demo.choose('Add files');

			expect(opened).toBe(1);
			expect(demo.menuItems()).toEqual([]);
			expect(demo.bubbles()).toEqual([]);
		});

		it('adds files across selections, keeps the text, and removes one without sending', () => {
			const demo = setup();
			demo.type('Rename the service');

			demo.attach('app.ts');
			demo.attach('notes.md');
			expect(demo.chips()).toEqual(['app.ts', 'notes.md']);

			demo.click('Remove app.ts');

			expect(demo.chips()).toEqual(['notes.md']);
			expect(demo.textarea.value).toBe('Rename the service');
			expect(demo.bubbles()).toEqual([]);
		});

		it('clears the files, but keeps a chosen tool, when the message is sent', async () => {
			const demo = setup();
			await demo.choose('Web search');
			demo.attach('app.ts');

			await demo.sendAndFinish();

			expect(demo.chips()).toEqual(['Web search']);
		});

		it('turns a tool on from the menu and off from its chip', async () => {
			const demo = setup();

			await demo.choose('Deep research');
			expect(demo.chips()).toEqual(['Deep research']);

			await demo.openMenu();
			const items = demo.menuItems();
			const item = (label: string) => items.find((candidate) => candidate.textContent?.trim() === label)!;
			expect(item('Deep research').getAttribute('aria-checked')).toBe('true');
			expect(item('Run commands').getAttribute('aria-checked')).toBe('false');
			item('Run commands').click();
			demo.fixture.detectChanges();
			await demo.fixture.whenStable();
			expect(demo.chips()).toEqual(['Deep research', 'Run commands']);

			demo.click('Turn off Deep research');

			expect(demo.chips()).toEqual(['Run commands']);
		});

		it('turns a tool off when it is chosen again', async () => {
			const demo = setup();

			await demo.choose('Web search');
			await demo.choose('Web search');

			expect(demo.chips()).toEqual([]);
		});

		it('clears files and tools on reset', async () => {
			const demo = setup();
			await demo.choose('Web search');
			demo.attach('app.ts');

			demo.reset().click();
			demo.fixture.detectChanges();

			expect(demo.chips()).toEqual([]);
		});
	});

	it('does not send an empty field', () => {
		const demo = setup();
		demo.type('   ');

		expect(demo.send().disabled).toBe(true);

		demo.pressEnter();

		expect(demo.bubbles()).toEqual([]);
	});

	it('sends on Enter, but not on Shift+Enter or while an IME is composing', async () => {
		const demo = setup();

		expect(demo.pressEnter({ shiftKey: true }).defaultPrevented).toBe(false);
		expect(demo.pressEnter({ isComposing: true }).defaultPrevented).toBe(false);
		expect(demo.bubbles()).toEqual([]);

		expect(demo.pressEnter().defaultPrevented).toBe(true);
		expect(demo.bubbles()).toEqual([FIRST]);

		await demo.advance(15000);
	});

	it('resets to the empty state and the first message', async () => {
		const demo = setup();
		await demo.sendAndFinish();

		demo.reset().click();
		demo.fixture.detectChanges();

		expect(demo.text()).toContain('What should we build?');
		expect(demo.bubbles()).toEqual([]);
		expect(demo.textarea.value).toBe(FIRST);
	});

	it('drops what was typed when it is reset', async () => {
		const demo = setup();
		demo.type('Half a thought');

		demo.reset().click();
		demo.fixture.detectChanges();

		expect(demo.textarea.value).toBe(FIRST);
	});

	it('keeps a step open or closed once the person has chosen', async () => {
		const demo = setup();
		demo.send().click();
		demo.fixture.detectChanges();

		await demo.advance(700);
		expect(demo.expanded()).toEqual([true]);

		await demo.advance(15000);
		expect(demo.expanded()).toEqual([false, false]);

		demo.element.querySelector<HTMLButtonElement>('[data-slot="trace-collapsible-trigger"]')!.click();
		demo.fixture.detectChanges();

		expect(demo.expanded()).toEqual([true, false]);
	});

	it('anchors the scroll on the turns of the person and animates them only when motion is allowed', async () => {
		const demo = setup();
		await demo.sendAndFinish();

		const items = Array.from(demo.element.querySelectorAll('[data-slot="message-scroller-item"]'));

		expect(items).toHaveLength(2);
		expect(items[0].className).toContain('motion-safe:animate-in');
		expect(items[0].className).not.toMatch(/(^|\s)animate-in/);
		expect(items[1].className).not.toContain('animate-in');
	});

	it('does not break when it is destroyed while a reply streams', async () => {
		const demo = setup();
		demo.send().click();
		demo.fixture.detectChanges();
		await demo.advance(1000);

		demo.fixture.destroy();

		await expect(vi.runAllTimersAsync()).resolves.not.toThrow();
	});
});
