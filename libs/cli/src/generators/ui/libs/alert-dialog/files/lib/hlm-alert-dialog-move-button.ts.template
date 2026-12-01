import { Directive } from '@angular/core';
import { BrnDialogMoveButton } from '@spartan-ng/brain/dialog';

/**
 * The keyboard path of a draggable alert dialog: place it in the content (it has no template of its
 * own), with an accessible name and, through `aria-describedby`, the keys it handles.
 */
@Directive({
	selector: 'button[hlmAlertDialogMoveButton]',
	exportAs: 'hlmAlertDialogMoveButton',
	hostDirectives: [BrnDialogMoveButton],
	host: { 'data-slot': 'alert-dialog-move' },
})
export class HlmAlertDialogMoveButton {}
