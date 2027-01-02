import { Directive } from '@angular/core';
import { injectBrnColorPicker } from './brn-color-picker.token';

/** The button that takes the color away. */
@Directive({
	selector: 'button[brnColorClear]',
	exportAs: 'brnColorClear',
	host: {
		type: 'button',
		'data-slot': 'color-clear',
		'[attr.disabled]': '_picker.mutableDisabled() ? "" : null',
		'[attr.data-disabled]': '_picker.mutableDisabled() ? "" : null',
		'(click)': '_onClick()',
	},
})
export class BrnColorClear {
	protected readonly _picker = injectBrnColorPicker();

	protected _onClick(): void {
		this._picker.select(null);
		this._picker.picked.emit(this._picker.value());
	}
}
