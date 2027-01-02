import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { HlmColorPickerImports } from '@spartan-ng/helm/color-picker';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';

@Component({
	selector: 'spartan-color-picker-preview',
	imports: [HlmColorPickerImports, HlmPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-color-picker [swatches]="_swatches" [(value)]="_color">
			<hlm-color-picker-trigger class="w-48" aria-label="Color" />
			<hlm-color-picker-content *hlmPopoverPortal aria-label="Color">
				<hlm-color-swatches aria-label="Ready colors" />
				<hlm-color-area aria-label="Shade" />
				<hlm-color-hue aria-label="Hue" />
				<hlm-color-code />
			</hlm-color-picker-content>
		</hlm-color-picker>
	`,
})
export class ColorPickerPreview {
	protected readonly _swatches = [
		{ value: '#cf222e', label: 'Red' },
		{ value: '#bf8700', label: 'Gold' },
		{ value: '#1a7f37', label: 'Green' },
		{ value: '#0969da', label: 'Blue' },
		{ value: '#8250df', label: 'Violet' },
		{ value: '#6e7781', label: 'Gray' },
	];
	protected readonly _color = signal<string | null>('#1a7f37');
}

export const defaultImports = `
import { HlmColorPickerImports } from '@spartan-ng/helm/color-picker';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
`;

export const defaultSkeleton = `
<hlm-color-picker [(value)]="color">
	<hlm-color-picker-trigger aria-label="Color" />
	<hlm-color-picker-content *hlmPopoverPortal aria-label="Color">
		<hlm-color-area aria-label="Shade" />
		<hlm-color-hue aria-label="Hue" />
		<hlm-color-code />
	</hlm-color-picker-content>
</hlm-color-picker>
`;
