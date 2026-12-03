import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mountDemo } from '../../../../shared/ai/testing';
import { MessagePreview } from './message.preview';

vi.mock('@spartan-ng/helm/tooltip', () => import('../../../../shared/ai/tooltip.stub'));

describe('MessagePreview', () => {
	const writeText = vi.fn<(text: string) => Promise<void>>();

	beforeEach(() => {
		vi.useFakeTimers();
		writeText.mockReset().mockResolvedValue(undefined);
		Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
	});

	afterEach(() => {
		vi.useRealTimers();
		Reflect.deleteProperty(navigator, 'clipboard');
	});

	const setup = () => {
		const demo = mountDemo(MessagePreview);
		const buttons = (label: string) =>
			Array.from(
				demo.element.querySelectorAll<HTMLButtonElement>(`[data-slot="message-footer"] button[aria-label="${label}"]`),
			);
		const pressed = (label: string) => buttons(label)[0].getAttribute('aria-pressed');
		const press = (label: string, index = 0) => {
			buttons(label)[index].click();
			demo.fixture.detectChanges();
		};
		const reply = () => demo.element.querySelector('[data-slot="message-content"] spartan-markdown')!;

		return { ...demo, buttons, pressed, press, reply };
	};

	it('shows the question as a bubble and the reply as Markdown with a code block', () => {
		const demo = setup();

		expect(demo.element.querySelector('[data-slot="bubble-content"]')?.textContent).toContain(
			'How do I add a settings dialog?',
		);
		expect(demo.reply().querySelector('[data-slot="code-block-content"]')?.textContent).toContain(
			'ng g @spartan-ng/cli:ui dialog',
		);
		expect(demo.reply().querySelector('strong')?.textContent).toBe('Esc');
	});

	it('gives every action an accessible name and a matching tooltip', () => {
		const demo = setup();
		const tooltips = Array.from(demo.element.querySelectorAll('[data-slot="message-footer"] button')).map((button) => [
			button.getAttribute('aria-label'),
			button.getAttribute('data-tooltip'),
		]);

		expect(tooltips.every(([label, tooltip]) => label === tooltip)).toBe(true);

		expect(demo.buttons('Copy')).toHaveLength(2);
		for (const label of ['Good response', 'Bad response', 'Retry']) {
			expect(demo.buttons(label)).toHaveLength(1);
		}
	});

	it('copies the reply, shows Copied for two seconds, then goes back', async () => {
		const demo = setup();

		demo.press('Copy', 1);
		await demo.advance(0);

		expect(writeText).toHaveBeenCalledWith(expect.stringContaining('Install Dialog'));
		expect(demo.buttons('Copied')).toHaveLength(1);

		await demo.advance(2000);

		expect(demo.buttons('Copied')).toHaveLength(0);
		expect(demo.buttons('Copy')).toHaveLength(2);
	});

	it('copies the question from the person turn', async () => {
		const demo = setup();

		demo.press('Copy', 0);
		await demo.advance(0);

		expect(writeText).toHaveBeenCalledWith(expect.stringContaining('How do I add a settings dialog?'));
	});

	it('restarts the two seconds when copied again', async () => {
		const demo = setup();

		demo.press('Copy', 1);
		await demo.advance(1500);
		demo.press('Copied');
		await demo.advance(1500);

		expect(demo.buttons('Copied')).toHaveLength(1);

		await demo.advance(500);

		expect(demo.buttons('Copied')).toHaveLength(0);
	});

	it('does not claim it copied when the clipboard refuses', async () => {
		writeText.mockRejectedValue(new Error('blocked'));
		const demo = setup();

		demo.press('Copy', 1);
		await demo.advance(0);

		expect(demo.buttons('Copied')).toHaveLength(0);
	});

	it('does not break when there is no clipboard', async () => {
		Reflect.deleteProperty(navigator, 'clipboard');
		const demo = setup();

		demo.press('Copy', 1);
		await demo.advance(0);

		expect(demo.buttons('Copied')).toHaveLength(0);
	});

	it('toggles the feedback buttons, one at a time', () => {
		const demo = setup();

		expect([demo.pressed('Good response'), demo.pressed('Bad response')]).toEqual(['false', 'false']);

		demo.press('Good response');
		expect([demo.pressed('Good response'), demo.pressed('Bad response')]).toEqual(['true', 'false']);

		demo.press('Bad response');
		expect([demo.pressed('Good response'), demo.pressed('Bad response')]).toEqual(['false', 'true']);

		demo.press('Bad response');
		expect([demo.pressed('Good response'), demo.pressed('Bad response')]).toEqual(['false', 'false']);
	});

	it('streams the reply again on retry, without showing raw syntax, and clears the feedback', async () => {
		const demo = setup();
		demo.press('Good response');

		demo.press('Retry');

		expect(demo.reply().textContent?.trim()).toBe('');
		expect(demo.buttons('Retry')[0].disabled).toBe(true);
		expect(demo.pressed('Good response')).toBe('false');

		const seen: string[] = [];
		for (let step = 0; step < 80 && demo.buttons('Retry')[0].disabled; step++) {
			await demo.advance(30);
			seen.push(demo.reply().textContent ?? '');
		}

		expect(seen.length).toBeGreaterThan(5);
		expect(seen.some((text) => /\*\*|```/.test(text))).toBe(false);
		expect(demo.buttons('Retry')[0].disabled).toBe(false);
		expect(demo.reply().textContent).toContain('Esc');
		expect(demo.reply().querySelector('[data-slot="code-block-content"]')).not.toBeNull();
	});

	it('ignores a second retry while the reply is streaming', async () => {
		const demo = setup();

		demo.press('Retry');
		await demo.advance(60);
		const partial = demo.reply().textContent;
		demo.buttons('Retry')[0].click();
		await demo.advance(0);

		expect(demo.reply().textContent).toBe(partial);
	});

	it('leaves no timers behind once it is destroyed', async () => {
		const demo = setup();

		demo.press('Copy', 1);
		await demo.advance(0);
		demo.press('Retry');
		demo.fixture.destroy();

		expect(vi.getTimerCount()).toBe(0);
	});
});
