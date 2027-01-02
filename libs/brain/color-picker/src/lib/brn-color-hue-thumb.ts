import { computed, Directive } from '@angular/core';
import { BrnSliderThumb } from '@spartan-ng/brain/slider';
import { describeBrnColor } from './brn-color';
import { injectBrnColorPicker } from './brn-color-picker.token';

/** The handle of the hue's slider; a screen reader reads the name of the hue. */
@Directive({
	selector: '[brnColorHueThumb]',
	exportAs: 'brnColorHueThumb',
	host: {
		'data-slot': 'color-hue-thumb',
		'[attr.aria-valuetext]': '_valueText()',
		'[style.background-color]': '_picker.hueColor()',
	},
})
export class BrnColorHueThumb extends BrnSliderThumb {
	protected readonly _picker = injectBrnColorPicker();

	protected readonly _valueText = computed(() => {
		const name = this._picker.describeColor()(describeBrnColor(this._picker.hueColor()));
		return `${Math.round(this._picker.hue())}°, ${name}`;
	});
}
