import { Directive } from '@angular/core';
import { BrnColorPicker, BrnColorPickerPopover } from '@spartan-ng/brain/color-picker';
import { BrnPopover } from '@spartan-ng/brain/popover';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmColorPicker],hlm-color-picker',
	exportAs: 'hlmColorPicker',
	hostDirectives: [
		{
			directive: BrnColorPicker,
			inputs: ['value', 'disabled', 'swatches', 'noneLabel', 'describeColor'],
			outputs: ['valueChange', 'valueCommit', 'picked'],
		},
		{
			directive: BrnPopover,
			inputs: ['align', 'sideOffset', 'offsetX', 'restoreFocus', 'state'],
			outputs: ['stateChanged', 'closed'],
		},
		{ directive: BrnColorPickerPopover, inputs: ['autoCloseOnSelect'] },
	],
})
export class HlmColorPicker {
	constructor() {
		classes(() => 'block');
	}
}
