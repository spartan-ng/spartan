import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import type { BrnColorSwatchOption, BrnColorValue } from '@spartan-ng/brain/color-picker';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { fireEvent, render } from '@testing-library/angular';
import { userEvent } from '@vitest/browser/context';
import { HlmColorPickerImports } from '../../index';

@Component({
	selector: 'hlm-color-picker-host',
	imports: [HlmColorPickerImports, HlmPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-color-picker
			[swatches]="swatches"
			[autoCloseOnSelect]="autoClose()"
			[(value)]="value"
			(closed)="focusWhenClosed = activeElement()"
		>
			<hlm-color-picker-trigger buttonId="color" />
			<hlm-color-picker-content *hlmPopoverPortal [aria-label]="label()" [aria-labelledby]="labelledby()">
				<hlm-color-swatches aria-label="Ready colors" />
				<hlm-color-area aria-label="Shade" />
				<hlm-color-hue aria-label="Hue" />
				<hlm-color-code />
				<hlm-color-contrast against="#ffffff">Hard to read</hlm-color-contrast>
				<button hlmColorClear>No color</button>
			</hlm-color-picker-content>
		</hlm-color-picker>
	`,
})
class HlmColorPickerHost {
	public readonly swatches: BrnColorSwatchOption[] = [
		{ value: '#1a7f37', label: 'forest' },
		{ value: '#ffffff', label: 'white' },
		{ value: '#cf222e', label: 'red' },
	];
	public readonly value = signal<BrnColorValue>('#654321');
	public readonly autoClose = signal(false);
	public readonly label = signal<string | null>(null);
	public readonly labelledby = signal<string | null>(null);
	public focusWhenClosed: Element | null = null;

	public activeElement(): Element | null {
		return document.activeElement;
	}
}

@Component({
	imports: [HlmColorPickerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-color-picker value="#1a7f37"><hlm-color-picker-trigger /></hlm-color-picker>
		<hlm-color-picker value="#1a7f37"><hlm-color-picker-trigger>Text color</hlm-color-picker-trigger></hlm-color-picker>
		<hlm-color-picker value="#1a7f37"><hlm-color-picker-trigger aria-label="Accent" /></hlm-color-picker>
		<span id="heading">Heading</span>
		<hlm-color-picker value="#1a7f37"><hlm-color-picker-trigger aria-labelledby="heading" /></hlm-color-picker>
	`,
})
class HlmColorPickerTriggers {}

describe('HlmColorPickerTrigger', () => {
	it('should be named by its label, or by its content without the code twice', async () => {
		const view = await render(HlmColorPickerTriggers);
		const buttons = view.getAllByRole('button');
		const names = ['dark green, #1A7F37', 'Text color dark green, #1A7F37', 'Accent', 'Heading'];
		expect(buttons).toHaveLength(names.length);
		buttons.forEach((button, index) => {
			expect(button).toHaveAccessibleName(names[index]);
			expect(button).toHaveAccessibleDescription('dark green, #1A7F37');
		});
		expect(buttons[0]).toHaveTextContent('#1A7F37');
		expect(view.container.querySelectorAll('hlm-color-picker-trigger[aria-label]')).toHaveLength(0);
	});
});

describe('HlmColorPicker popover', () => {
	const user = userEvent.setup();
	const dialog = () => document.querySelector<HTMLElement>('[role="dialog"]');
	const swatch = (name: string) => document.querySelector(`[role="radio"][aria-label^="${name}"]`) as HTMLButtonElement;
	const isClosed = () => vi.waitFor(() => expect(dialog()).toBeNull());

	async function setup() {
		const view = await render(HlmColorPickerHost);
		const host = view.fixture.componentInstance;
		const trigger = document.getElementById('color') as HTMLButtonElement;
		return {
			view,
			host,
			trigger,
			open: async () => {
				trigger.focus();
				trigger.click();
				await vi.waitFor(() => expect(dialog()?.contains(document.activeElement)).toBe(true));
			},
		};
	}

	it('should open a dialog named after its trigger, which the color describes', async () => {
		const { trigger, open } = await setup();
		expect(trigger).toHaveTextContent('#654321');
		expect(document.getElementById(trigger.getAttribute('aria-describedby') ?? '')).toHaveTextContent('brown, #654321');
		await open();
		expect(dialog()).toHaveAttribute('aria-labelledby', 'color');
	});

	it.each([
		[null, null, null, 'color'],
		['Accent', null, 'Accent', null],
		['Accent', 'heading', 'Accent', 'heading'],
		[null, 'heading', null, 'heading'],
	])('should name the dialog with the label %s and the labelling element %s', async (label, by, ariaLabel, ariaBy) => {
		const { host, open } = await setup();
		host.label.set(label);
		host.labelledby.set(by);
		await open();
		expect(dialog()?.getAttribute('aria-label')).toBe(ariaLabel);
		expect(dialog()?.getAttribute('aria-labelledby')).toBe(ariaBy);
	});

	it.each(['{Escape}', '{Shift>}{Escape}{/Shift}'])(
		'should take the color back with %s and the focus',
		async (keys) => {
			const { host, trigger, open } = await setup();
			await open();
			swatch('red').click();
			expect(host.value()).toBe('#cf222e');
			await user.keyboard(keys);
			await isClosed();
			expect(host.value()).toBe('#654321');
			expect(document.activeElement).toBe(trigger);
			expect(host.focusWhenClosed).toBe(trigger);
		},
	);

	it('should keep the color with a click elsewhere', async () => {
		const { host, open } = await setup();
		await open();
		swatch('red').click();
		fireEvent.pointerDown(document.body);
		fireEvent.click(document.body);
		await isClosed();
		expect(host.value()).toBe('#cf222e');
	});

	it('should close with a click on a swatch, but not with an arrow, when asked to', async () => {
		const { view, host, open } = await setup();
		host.autoClose.set(true);
		view.detectChanges();
		await open();
		swatch('forest').focus();
		await user.keyboard('{ArrowRight}');
		expect(host.value()).toBe('#ffffff');
		expect(dialog()).not.toBeNull();
		await user.keyboard('{Enter}');
		await isClosed();
		expect(host.value()).toBe('#ffffff');
	});
});
