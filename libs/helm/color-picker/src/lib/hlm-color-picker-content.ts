import { Directive, input } from '@angular/core';
import { injectBrnColorPicker } from '@spartan-ng/brain/color-picker';
import { HlmPopoverContent } from '@spartan-ng/helm/popover';
import { classes } from '@spartan-ng/helm/utils';

/** The dialog of a color picker, named after its button unless it has a name of its own. */
@Directive({
	selector: '[hlmColorPickerContent],hlm-color-picker-content',
	exportAs: 'hlmColorPickerContent',
	hostDirectives: [HlmPopoverContent],
	host: {
		role: 'dialog',
		tabindex: '-1',
		'data-slot': 'color-picker-content',
		'[attr.aria-label]': 'ariaLabel()',
		'[attr.aria-labelledby]': 'ariaLabelledby() || (ariaLabel() ? null : _picker.labelableId())',
	},
})
export class HlmColorPickerContent {
	protected readonly _picker = injectBrnColorPicker();

	/** The name of the dialog. */
	public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

	/** ID of the element that labels the dialog; it goes before `aria-label`. */
	public readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });

	constructor() {
		// In rem: a layout with a smaller spacing does not make the texts smaller.
		classes(() => 'max-h-[calc(100vh-1rem)] w-[16rem] max-w-[calc(100vw-1rem)] overflow-y-auto');
	}
}
