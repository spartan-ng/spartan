import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { HlmColorPickerImports } from '@spartan-ng/helm/color-picker';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';

@Component({
	selector: 'spartan-color-picker-contrast',
	imports: [HlmColorPickerImports, HlmPopoverImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'flex flex-col items-center gap-4' },
	template: `
		<p class="rounded-md border bg-white px-4 py-2" [style.color]="_color()">Text on white</p>
		<hlm-color-picker [(value)]="_color">
			<hlm-color-picker-trigger class="w-48" aria-label="Text color" />
			<hlm-color-picker-content *hlmPopoverPortal aria-label="Text color">
				<hlm-color-area aria-label="Shade" />
				<hlm-color-hue aria-label="Hue" />
				<hlm-color-contrast against="#ffffff">The text will be hard to read.</hlm-color-contrast>
			</hlm-color-picker-content>
		</hlm-color-picker>
	`,
})
export class ColorPickerContrast {
	protected readonly _color = signal<string | null>('#bf8700');
}
