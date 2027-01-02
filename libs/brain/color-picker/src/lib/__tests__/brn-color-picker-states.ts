import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnSliderTrack } from '@spartan-ng/brain/slider';
import { BrnColorPicker, BrnColorPickerImports, type BrnColorSwatchOption, type BrnColorValue } from '../../index';

export const SWATCHES: BrnColorSwatchOption[] = [
	{ value: null, label: 'Automatic' },
	{ value: '#1A7F37', label: 'forest' },
	{ value: '#ffffff', label: 'white' },
	{ value: '#000000', label: 'black' },
	{ value: '#0969da', label: 'blue' },
	{ value: 'no color', label: 'broken' },
	{ value: '#cf222e', label: 'red' },
	{ value: '#bf8700', label: 'gold' },
	{ value: '#8250df', label: 'violet' },
];

@Component({
	imports: [BrnColorPickerImports, BrnSliderTrack],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnColorPicker
			[swatches]="swatches"
			[disabled]="disabled()"
			[(value)]="value"
			(valueChange)="changes.push($event)"
			(valueCommit)="commits.push($event)"
			(picked)="picks.push($event)"
		>
			<div
				brnColorSwatches
				aria-label="Ready colors"
				[mixed]="mixed()"
				style="display: grid; grid-template-columns: repeat(4, 28px)"
			>
				@for (option of swatches; track option.label) {
					<button
						[brnColorSwatch]="option.value"
						[style.grid-column]="option.value === null ? '1 / -1' : null"
						style="height: 28px; overflow: hidden"
					>
						{{ option.label }}
					</button>
				}
			</div>
			@if (parts().includes('area')) {
				<div
					brnColorArea
					aria-label="Shade"
					style="position: relative; width: 200px; height: 100px; touch-action: none"
				>
					<div brnColorAreaThumb style="position: absolute; pointer-events: none">
						<input brnColorAreaInput="saturation" aria-label="Saturation" />
						<input brnColorAreaInput="brightness" aria-label="Brightness" />
					</div>
				</div>
			}
			@if (parts().includes('hue')) {
				<div
					brnColorHue
					aria-label="Hue"
					[disabled]="hueDisabled()"
					style="position: relative; width: 200px; touch-action: none"
				>
					<div brnSliderTrack style="height: 20px" data-testid="hue-track"></div>
					<span brnColorHueThumb style="position: absolute; width: 20px; height: 20px"></span>
				</div>
			}
			<label for="code">Code</label>
			<input brnColorInput id="code" />
			<p #contrast="brnColorContrast" [brnColorContrast]="against()" data-testid="contrast">
				{{ contrast.ratio() }}
			</p>
			<button brnColorClear>No color</button>
		</div>
	`,
})
export class ColorPickerHost {
	public readonly picker = viewChild.required(BrnColorPicker);
	public readonly swatches = SWATCHES;
	public readonly value = signal<BrnColorValue>('#1a7f37');
	public readonly mixed = signal(false);
	public readonly disabled = signal(false);
	public readonly hueDisabled = signal(false);
	public readonly parts = signal<('area' | 'hue')[]>(['area', 'hue']);
	public readonly against = signal<BrnColorValue>(null);
	public readonly changes: BrnColorValue[] = [];
	public readonly commits: BrnColorValue[] = [];
	public readonly picks: BrnColorValue[] = [];
}

export async function renderColorPicker(value: BrnColorValue = '#1a7f37') {
	const fixture = TestBed.createComponent(ColorPickerHost);
	const host = fixture.componentInstance;
	const find = <T extends HTMLElement>(selector: string) => fixture.nativeElement.querySelector(selector) as T;
	const settle = async () => {
		fixture.detectChanges();
		await fixture.whenStable();
	};
	host.value.set(value);
	await settle();
	return {
		container: fixture.nativeElement as HTMLElement,
		host,
		settle,
		swatch: (name: string) => find(`[role="radio"][aria-label^="${name}"]`),
		area: find('[role="group"][aria-label="Shade"]'),
		saturation: find<HTMLInputElement>('input[aria-label="Saturation"]'),
		brightness: find<HTMLInputElement>('input[aria-label="Brightness"]'),
		hue: find('[role="slider"][aria-label="Hue"]'),
		code: find<HTMLInputElement>('#code'),
		track: find('[data-testid="hue-track"]'),
		contrast: find('[data-testid="contrast"]'),
		clear: find('[data-slot="color-clear"]'),
	};
}
