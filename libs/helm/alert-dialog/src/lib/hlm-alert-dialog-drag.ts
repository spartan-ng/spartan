import { Directive } from '@angular/core';
import { BrnDialogDrag } from '@spartan-ng/brain/dialog';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAlertDialogDrag]',
	exportAs: 'hlmAlertDialogDrag',
	hostDirectives: [
		{
			directive: BrnDialogDrag,
			inputs: ['brnDialogDragDisabled: hlmAlertDialogDragDisabled', 'boundary'],
			outputs: ['moved'],
		},
	],
})
export class HlmAlertDialogDrag {
	constructor() {
		classes(() => 'data-moving:cursor-move data-moving:select-none');
	}
}
