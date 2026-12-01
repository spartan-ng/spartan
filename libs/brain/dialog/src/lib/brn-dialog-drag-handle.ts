import { CdkDragHandle } from '@angular/cdk/drag-drop';
import { Directive, ElementRef, inject } from '@angular/core';
import { BrnDialogDrag } from './brn-dialog-drag';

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
 * Controls inside the handle keep their own pointer handling.
 */
@Directive({
	selector: '[brnDialogDragHandle]',
	exportAs: 'brnDialogDragHandle',
	hostDirectives: [CdkDragHandle],
	host: {
		'(mousedown)': '_onPress($event)',
		'(touchstart)': '_onPress($event)',
		'(dblclick)': '_onDoubleClick($event)',
	},
})
export class BrnDialogDragHandle {
	private readonly _cdkHandle = inject(CdkDragHandle);
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly _drag = inject(BrnDialogDrag, { optional: true });

	constructor() {
		// The CDK drag listens on the pane, an ancestor, so this listener runs before it: a press on a
		// control disables the handle for that press only.
		const element = this._element.nativeElement;
		const disableForControls = (event: Event) => {
			this._cdkHandle.disabled = this._isOnControl(event);
		};
		element.addEventListener('mousedown', disableForControls, { capture: true });
		element.addEventListener('touchstart', disableForControls, { capture: true, passive: true });
	}

	protected _onPress(event: MouseEvent | TouchEvent): void {
		// Keep the focus where it is and select no text. Touch is left alone, so taps still click.
		if (event.type === 'mousedown' && !this._isOnControl(event)) event.preventDefault();
	}

	protected _onDoubleClick(event: MouseEvent): void {
		if (this._isOnControl(event)) return;
		this._drag?._recentre();
	}

	private _isOnControl(event: Event): boolean {
		const handle = this._element.nativeElement;
		const target = event.target instanceof Element ? event.target : null;
		const control = target?.closest(INTERACTIVE_SELECTOR);
		return !!control && control !== handle && handle.contains(control);
	}
}
