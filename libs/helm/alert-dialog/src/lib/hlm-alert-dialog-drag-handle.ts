import { Directive } from '@angular/core';
import { BrnDialogDragHandle } from '@spartan-ng/brain/dialog';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmAlertDialogDragHandle]',
	exportAs: 'hlmAlertDialogDragHandle',
	hostDirectives: [BrnDialogDragHandle],
	host: { 'data-slot': 'alert-dialog-drag-handle' },
})
export class HlmAlertDialogDragHandle {
	constructor() {
		classes(() => 'cursor-move touch-none select-none');
	}
}
