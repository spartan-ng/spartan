import { Directive, inject } from '@angular/core';
import { BrnDialogDrag } from './brn-dialog-drag';

const DIRECTIONS: Record<string, [number, number]> = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
};

/**
 * The keyboard path for a draggable dialog. While the button has focus, the arrow keys move the
 * dialog by `keyboardStep` (Shift: five times as far) and Home centres it. Escape and Tab are left
 * alone, so Escape still closes the dialog and Tab leaves the button.
 */
@Directive({
	selector: 'button[brnDialogMoveButton]',
	exportAs: 'brnDialogMoveButton',
	host: {
		type: 'button',
		'aria-keyshortcuts': 'ArrowUp ArrowDown ArrowLeft ArrowRight Home',
		'[attr.aria-disabled]': '_drag.isDisabled() ? "true" : null',
		'(keydown)': '_onKeydown($event)',
	},
})
export class BrnDialogMoveButton {
	protected readonly _drag = inject(BrnDialogDrag);

	protected _onKeydown(event: KeyboardEvent): void {
		if (event.altKey || event.ctrlKey || event.metaKey) return;

		if (event.key === 'Home') {
			event.preventDefault();
			this._drag._recentre();
			return;
		}

		const direction = DIRECTIONS[event.key];
		if (!direction) return;

		event.preventDefault();
		const step = this._drag.keyboardStep() * (event.shiftKey ? 5 : 1);
		this._drag._moveBy(direction[0] * step, direction[1] * step);
	}
}
