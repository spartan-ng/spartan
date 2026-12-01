import { Directive } from '@angular/core';
import { BrnDialogDragHandle } from '@spartan-ng/brain/dialog';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: '[hlmDialogDragHandle]',
	exportAs: 'hlmDialogDragHandle',
	hostDirectives: [BrnDialogDragHandle],
	host: { 'data-slot': 'dialog-drag-handle' },
})
export class HlmDialogDragHandle {
	constructor() {
		classes(() => 'cursor-move touch-none select-none');
	}
}
