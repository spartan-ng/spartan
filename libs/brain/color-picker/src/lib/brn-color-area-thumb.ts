import { Directive } from '@angular/core';
import { injectBrnColorArea } from './brn-color-area.token';
import { injectBrnColorPicker } from './brn-color-picker.token';

/** The handle of a color area, where its color is. */
@Directive({
	selector: '[brnColorAreaThumb]',
	exportAs: 'brnColorAreaThumb',
	host: {
		'data-slot': 'color-area-thumb',
		'[attr.data-disabled]': '_picker.mutableDisabled() ? "" : null',
		'[attr.data-empty]': '_picker.value() === null ? "" : null',
		'[style.inset-inline-start.%]': '_picker.saturation()',
		'[style.inset-block-start.%]': '100 - _picker.brightness()',
		'[style.transform]': '_area.isRtl() ? "translate(50%, -50%)" : "translate(-50%, -50%)"',
		'[style.background-color]': '_picker.value()',
	},
})
export class BrnColorAreaThumb {
	protected readonly _picker = injectBrnColorPicker();
	protected readonly _area = injectBrnColorArea();
}
