import type { BooleanInput } from '@angular/cdk/coercion';
import { booleanAttribute, DestroyRef, Directive, DOCUMENT, inject, input, Renderer2 } from '@angular/core';
import { BrnOverlay } from '@spartan-ng/brain/overlay';
import { provideBrnPopoverDefaultOptions } from '@spartan-ng/brain/popover';
import { injectBrnColorPicker } from './brn-color-picker.token';

/**
 * Joins a color picker with the popover on the same element: Escape takes the color back that was
 * there when the popover opened, any other way to close it keeps the color picked, and closing
 * touches the control. The content is the dialog, so that it can have a name of its own.
 */
@Directive({
	selector: '[brnColorPickerPopover]',
	exportAs: 'brnColorPickerPopover',
	providers: [provideBrnPopoverDefaultOptions({ role: null })],
})
export class BrnColorPickerPopover {
	private readonly _picker = injectBrnColorPicker();
	private readonly _overlay = inject(BrnOverlay);

	/** If true, the popover closes when a swatch or no color is clicked. */
	public readonly autoCloseOnSelect = input<boolean, BooleanInput>(false, {
		transform: booleanAttribute,
	});

	private _escape: Event | null = null;

	constructor() {
		this._picker.overlayState.set('closed');

		this._overlay.stateChanged.subscribe((state) => {
			if (state === 'open') {
				this._picker.remember();
				this._picker.overlayState.set('open');
				return;
			}
			// The overlay does not say why it closes. An event has a phase only while it is dispatched.
			if (this._escape && this._escape.eventPhase !== Event.NONE) this._picker.restore();
			this._picker.endDrag();
			this._picker.overlayState.set('closed');
			this._picker.touch();
		});

		this._picker.picked.subscribe(() => {
			if (this.autoCloseOnSelect()) this._overlay.close();
		});

		// Captured, so that it is known before the overlay, whose listener is on the body, closes.
		const stop = inject(Renderer2).listen(
			inject(DOCUMENT),
			// Not `keydown.escape`: the overlay closes with Shift+Escape too.
			'keydown',
			(event: KeyboardEvent) => {
				if (event.key === 'Escape') this._escape = event;
			},
			{ capture: true },
		);
		inject(DestroyRef).onDestroy(stop);
	}
}
