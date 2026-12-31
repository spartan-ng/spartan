import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmColorPickerImports } from '@spartan-ng/helm/color-picker';

@Component({
	selector: 'spartan-color-picker-disabled',
	imports: [HlmColorPickerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-color-picker disabled value="#8250df">
			<hlm-color-picker-trigger class="w-48" aria-label="Color" />
		</hlm-color-picker>
	`,
})
export class ColorPickerDisabled {}
