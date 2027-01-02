import type { NumberInput } from '@angular/cdk/coercion';
import { computed, Directive, input, numberAttribute } from '@angular/core';
import { brnColorContrast, type BrnColorValue, parseBrnColor } from './brn-color';
import { injectBrnColorPicker } from './brn-color-picker.token';

/** Compares the color with the one it is seen with, as a text with its background. */
@Directive({
	selector: '[brnColorContrast]',
	exportAs: 'brnColorContrast',
	host: {
		'data-slot': 'color-contrast',
		'[attr.data-state]': 'isInsufficient() ? "insufficient" : "sufficient"',
	},
})
export class BrnColorContrast {
	private readonly _picker = injectBrnColorPicker();

	/** The other color of the pair; without one there is nothing to compare. */
	public readonly against = input.required<BrnColorValue | undefined>({
		alias: 'brnColorContrast',
	});

	/** The least ratio that is enough; the default is that of WCAG 2.2 for text, level AA. */
	public readonly minimum = input<number, NumberInput>(4.5, { transform: numberAttribute });

	/** The contrast ratio of the pair from 1 to 21, `null` when one of the two has no color. */
	public readonly ratio = computed(() => {
		const color = this._picker.value();
		const other = parseBrnColor(this.against());
		return color && other ? brnColorContrast(color, other) : null;
	});

	/** Whether the pair has too little contrast. */
	public readonly isInsufficient = computed(() => {
		const ratio = this.ratio();
		return ratio !== null && ratio < this.minimum();
	});
}
