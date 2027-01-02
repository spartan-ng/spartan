import { Directive, input } from '@angular/core';
import type { BrnColorValue } from '@spartan-ng/brain/color-picker';
import { classes } from '@spartan-ng/helm/utils';

/** A small square of a color; crossed out for no color. */
@Directive({
	selector: '[hlmColorSample],hlm-color-sample',
	exportAs: 'hlmColorSample',
	host: {
		'aria-hidden': 'true',
		'data-slot': 'color-sample',
		'[attr.data-empty]': 'color() === null ? "" : null',
		'[style.background-color]': 'color()',
	},
})
export class HlmColorSample {
	public readonly color = input.required<BrnColorValue>();

	constructor() {
		classes(
			() =>
				'spartan-color-sample border-foreground/50 block size-4 shrink-0 border forced-color-adjust-none data-empty:bg-[linear-gradient(to_top_right,transparent_45%,var(--foreground)_45%,var(--foreground)_55%,transparent_55%)]',
		);
	}
}
