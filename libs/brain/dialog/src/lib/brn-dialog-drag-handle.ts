import { DestroyRef, Directive, ElementRef, inject, Renderer2 } from '@angular/core';
import { BrnDialogDrag } from './brn-dialog-drag';
import { brnDialogDragControl } from './brn-dialog-drag-control';
import { BrnDialogRef } from './brn-dialog-ref';

/** Controls that keep their own pointer handling inside a handle: a press on them never starts a move. */
const INTERACTIVE_SELECTOR = [
	'a[href]',
	'button',
	'input',
	'select',
	'textarea',
	'label',
	'[contenteditable]:not([contenteditable="false"])',
	'[role="button"]',
	'[role="link"]',
	'[role="checkbox"]',
	'[role="switch"]',
	'[role="tab"]',
	'[role="menuitem"]',
	'[role="combobox"]',
	'[role="slider"]',
].join(',');

/**
 * Marks the element a draggable dialog moves by, normally its header. A press moved past the drag
 * threshold moves the dialog, a click stays a click, a double click centres the dialog again.
 * Controls inside the handle keep their own pointer handling. While the dialog cannot move (moving
 * turned off, no `brnDialogDrag` around it, or a dialog the overlay does not place globally) the
 * handle carries `data-disabled` and leaves presses alone.
 */
@Directive({
	selector: '[brnDialogDragHandle]',
	exportAs: 'brnDialogDragHandle',
	host: {
		'[attr.data-disabled]': '_disabled() ? "" : null',
		'(mousedown)': '_onPress($event)',
		'(dblclick)': '_onDoubleClick($event)',
	},
})
export class BrnDialogDragHandle {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly _control = brnDialogDragControl(
		inject(BrnDialogDrag, { optional: true }),
		inject(BrnDialogRef, { optional: true }),
	);

	constructor() {
		const element = this._element.nativeElement;
		this._control?.addHandle(element);

		// The CDK drag listens on the pane, an ancestor, so these capture listeners run before it: a press
		// on a control disables the handle for that press only.
		const renderer = inject(Renderer2);
		const disableForControls = (event: Event) => {
			this._control?.setHandleEnabled(element, !this._isOnControl(event));
		};
		const removeMouse = renderer.listen(element, 'mousedown', disableForControls, { capture: true });
		const removeTouch = renderer.listen(element, 'touchstart', disableForControls, { capture: true, passive: true });

		inject(DestroyRef).onDestroy(() => {
			removeMouse();
			removeTouch();
			this._control?.removeHandle(element);
		});
	}

	protected _disabled(): boolean {
		return !this._control || this._control.disabled();
	}

	protected _onPress(event: MouseEvent): void {
		// Keep the focus where it is and select no text. Touch is left alone, so taps still click.
		if (!this._disabled() && !this._isOnControl(event)) event.preventDefault();
	}

	protected _onDoubleClick(event: MouseEvent): void {
		if (this._isOnControl(event)) return;
		this._control?.recentre();
	}

	private _isOnControl(event: Event): boolean {
		const handle = this._element.nativeElement;
		const target = event.target instanceof Element ? event.target : null;
		const control = target?.closest(INTERACTIVE_SELECTOR);
		return !!control && control !== handle && handle.contains(control);
	}
}
