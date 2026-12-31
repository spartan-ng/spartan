import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { BrnColorPicker } from '@spartan-ng/brain/color-picker';
import { HlmColorPickerImports } from '@spartan-ng/helm/color-picker';

@Component({
	selector: 'spartan-color-picker-inline',
	imports: [BrnColorPicker, HlmColorPickerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnColorPicker class="flex w-64 flex-col gap-3" [(value)]="_color">
			<hlm-color-area aria-label="Shade" />
			<hlm-color-hue aria-label="Hue" />
			<hlm-color-code />
		</div>
	`,
})
export class ColorPickerInline {
	protected readonly _color = signal<string | null>('#0969da');
}
