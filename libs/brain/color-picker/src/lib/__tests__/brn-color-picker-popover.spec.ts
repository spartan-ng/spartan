import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverImports } from '@spartan-ng/brain/popover';
import { BrnSliderTrack } from '@spartan-ng/brain/slider';
import { userEvent } from '@vitest/browser/context';
import { BrnColorPicker, BrnColorPickerImports, brnColorToChannels, type BrnColorValue } from '../../index';

@Component({
	imports: [BrnColorPickerImports, BrnPopoverImports, BrnSliderTrack],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-popover
			brnColorPicker
			brnColorPickerPopover
			[(value)]="value"
			(valueChange)="onChange($event)"
			(valueCommit)="commits.push($event)"
		>
			<button id="trigger" brnPopoverTrigger>Open</button>
			<div *brnPopoverContent id="content">
				<div brnColorArea aria-label="Shade" style="width: 200px; height: 100px; touch-action: none">
					<div brnColorAreaThumb>
						<input brnColorAreaInput="saturation" aria-label="Saturation" />
						<input brnColorAreaInput="brightness" aria-label="Brightness" />
					</div>
				</div>
				<div brnColorHue aria-label="Hue" style="position: relative; width: 200px">
					<div brnSliderTrack style="height: 20px"></div>
					<span brnColorHueThumb style="position: absolute; width: 20px; height: 20px"></span>
				</div>
			</div>
		</brn-popover>
	`,
})
class ColorPickerPopoverHost {
	public readonly picker = viewChild.required(BrnColorPicker);
	public readonly value = signal<BrnColorValue>('#1a7f37');
	public readonly popover = viewChild.required(BrnPopover);
	public readonly changes: BrnColorValue[] = [];
	public readonly commits: BrnColorValue[] = [];
	public closesOnChange = false;

	public onChange(value: BrnColorValue): void {
		this.changes.push(value);
		if (this.closesOnChange) this.popover().close();
	}
}

describe('BrnColorPickerPopover', () => {
	const user = userEvent.setup();
	const content = () => document.getElementById('content');
	const saturation = () => document.querySelector('input[aria-label="Saturation"]') as HTMLInputElement;
	const brightness = () => document.querySelector('input[aria-label="Brightness"]') as HTMLInputElement;
	const hue = () => document.querySelector('[role="slider"][aria-label="Hue"]') as HTMLElement;

	async function setup() {
		const fixture = TestBed.createComponent(ColorPickerPopoverHost);
		fixture.autoDetectChanges();
		await fixture.whenStable();
		return {
			host: fixture.componentInstance,
			settle: () => fixture.whenStable(),
			open: async () => {
				await user.click(document.getElementById('trigger') as HTMLElement);
				await vi.waitFor(() => expect(content()?.contains(document.activeElement)).toBe(true));
				await fixture.whenStable();
			},
			escape: async () => {
				await user.keyboard('{Escape}');
				await vi.waitFor(() => expect(content()).toBeNull());
				await fixture.whenStable();
			},
		};
	}

	// The handles of a color that does not tell them stand where those of the green before it stood.
	it.each([
		{ name: 'a gray', value: '#777777', at: ['137', '0', '47'], raise: saturation, to: [137, 100, 47] },
		{ name: 'black', value: '#000000', at: ['137', '80', '0'], raise: brightness, to: [137, 80, 100] },
		{ name: 'no color', value: null, at: ['137', '80', '50'], raise: brightness, to: [137, 80, 100] },
	])('should take the handles of $name back with Escape', async ({ value, at, raise, to }) => {
		const { host, settle, open, escape } = await setup();
		expect(Math.round(host.picker().hue())).toBe(137);
		host.value.set(value);
		await settle();
		const handles = () => [hue().getAttribute('aria-valuenow'), saturation().value, brightness().value];
		await open();
		expect(handles()).toEqual(at);

		hue().focus();
		await user.keyboard('{Shift>}{ArrowRight}{ArrowRight}{/Shift}');
		if (value === '#000000') {
			saturation().focus();
			await user.keyboard('{Home}');
		}
		await settle();
		expect(handles()).not.toEqual(at);
		await escape();
		expect(host.value()).toBe(value);

		await open();
		expect(handles()).toEqual(at);
		raise().focus();
		await user.keyboard('{End}');
		const { hue: degrees, saturation: across, brightness: up } = brnColorToChannels(host.value() ?? '');
		expect([degrees, across, up].map(Math.round)).toEqual(to);
	});

	it('should emit nothing when Escape takes back the handles alone', async () => {
		const { host, settle, open, escape } = await setup();
		host.value.set('#777777');
		await settle();
		await open();
		hue().focus();
		await user.keyboard('{End}');
		await escape();
		expect(host.changes).toEqual([]);
	});

	it('should commit once when a listener of the change closes the popover during a drag', async () => {
		const { host, settle, open } = await setup();
		await open();
		host.closesOnChange = true;
		const area = document.querySelector('[aria-label="Shade"]') as HTMLElement;
		await user.click(area, { position: { x: 150, y: 20 } });
		await vi.waitFor(() => expect(content()).toBeNull());
		await settle();
		expect(host.changes).toHaveLength(1);
		expect(host.commits).toEqual(host.changes);
	});

	it('should take back the color from the opening, also after a write from outside', async () => {
		const { host, settle, open, escape } = await setup();
		await open();
		host.value.set('#cf222e');
		await settle();
		expect(hue()).toHaveAttribute('aria-valuenow', '356');
		await escape();
		expect(host.value()).toBe('#1a7f37');
		await open();
		expect(hue()).toHaveAttribute('aria-valuenow', '137');
	});
});
