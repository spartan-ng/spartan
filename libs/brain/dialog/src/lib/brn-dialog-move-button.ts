import { Directive, inject } from '@angular/core';
import { BrnDialogDrag } from './brn-dialog-drag';
import { brnDialogDragControl } from './brn-dialog-drag-control';
import { BrnDialogRef } from './brn-dialog-ref';

const DIRECTIONS: Record<string, [number, number]> = {
	ArrowLeft: [-1, 0],
	ArrowRight: [1, 0],
	ArrowUp: [0, -1],
	ArrowDown: [0, 1],
};

/**
 * The keyboard path for a draggable dialog. While the button has focus, the arrow keys move the
 * dialog by `keyboardStep` (Shift: five times as far) and Home centres it. Escape and Tab are left
 * alone, so Escape still closes the dialog and Tab leaves the button. A click does nothing.
 */
@Directive({
	selector: 'button[brnDialogMoveButton]',
	exportAs: 'brnDialogMoveButton',
	host: {
		type: 'button',
		'[attr.aria-disabled]': '_disabled() ? "true" : null',
		'(keydown)': '_onKeydown($event)',
	},
})
export class BrnDialogMoveButton {
	protected readonly _control = brnDialogDragControl(
		inject(BrnDialogDrag, { optional: true }),
		inject(BrnDialogRef, { optional: true }),
	);

	/** Without a `BrnDialogDrag` around it the button moves nothing, so it is marked disabled too. */
	protected _disabled(): boolean {
		return !this._control || this._control.disabled();
	}

	protected _onKeydown(event: KeyboardEvent): void {
		const control = this._control;
		// A button that moves nothing leaves every key to the page.
		if (!control || control.disabled() || event.altKey || event.ctrlKey || event.metaKey) return;

		if (event.key === 'Home') {
			event.preventDefault();
			control.recentre();
			return;
		}

		const direction = DIRECTIONS[event.key];
		if (!direction) return;

		event.preventDefault();
		const step = control.step() * (event.shiftKey ? 5 : 1);
		control.moveBy(direction[0] * step, direction[1] * step);
	}
}
