import { Directive } from '@angular/core';
import { BrnDialogDrag } from '@spartan-ng/brain/dialog';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmDialogDrag]',
	exportAs: 'hlmDialogDrag',
	hostDirectives: [
		{
			directive: BrnDialogDrag,
			inputs: ['brnDialogDragDisabled: hlmDialogDragDisabled', 'boundary', 'keyboardStep'],
			outputs: ['moved'],
		},
	],
})
export class HlmDialogDrag {
	constructor() {
		classes(() => 'data-moving:cursor-move data-moving:select-none');
	}
}
