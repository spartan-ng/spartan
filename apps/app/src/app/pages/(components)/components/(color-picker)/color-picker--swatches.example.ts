import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { HlmColorPickerImports } from '@spartan-ng/helm/color-picker';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';

@Component({
	selector: 'spartan-color-picker-swatches',
	imports: [HlmColorPickerImports, HlmPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-color-picker autoCloseOnSelect [swatches]="_swatches" [(value)]="_color">
			<hlm-color-picker-trigger class="w-48" aria-label="Text color" />
			<hlm-color-picker-content *hlmPopoverPortal aria-label="Text color" class="w-52">
				<hlm-color-swatches aria-label="Colors" />
			</hlm-color-picker-content>
		</hlm-color-picker>
	`,
})
export class ColorPickerSwatches {
	protected readonly _swatches = [
		{ value: null, label: 'Automatic' },
		{ value: '#cf222e', label: 'Red' },
		{ value: '#bf8700', label: 'Gold' },
		{ value: '#1a7f37', label: 'Green' },
		{ value: '#0969da', label: 'Blue' },
		{ value: '#8250df', label: 'Violet' },
	];
	protected readonly _color = signal<string | null>(null);
}
