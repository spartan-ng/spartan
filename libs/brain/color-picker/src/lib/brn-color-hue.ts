import type { NumberInput } from '@angular/cdk/coercion';
import {
	DestroyRef,
	Directive,
	ElementRef,
	inject,
	input,
	linkedSignal,
	numberAttribute,
	Renderer2,
} from '@angular/core';
import { BrnLabelable } from '@spartan-ng/brain/field';
import { BrnSlider, provideBrnSlider } from '@spartan-ng/brain/slider';
import { injectBrnColorPicker } from './brn-color-picker.token';

/**
 * The slider of a color picker's hue, in whole degrees; it is always disabled while the picker is.
 * Its track and handle are the slider's.
 */
@Directive({
	selector: '[brnColorHue]',
	exportAs: 'brnColorHue',
	providers: [
		provideBrnSlider(BrnColorHue),
		// The slider's field control would find the picker around it, and take it from its field as the
		// overlay closes: the label of the field would be for nothing.
		{ provide: BrnLabelable, useValue: null },
	],
	host: {
		'data-slot': 'color-hue',
		'(pointerdown)': '_endDragWithoutCapture($event)',
		'(lostpointercapture)': '_picker.endDrag($event.pointerId)',
	},
})
export class BrnColorHue extends BrnSlider {
	protected readonly _picker = injectBrnColorPicker();

	/** Maximum allowed slider value: the hue is an angle. */
	public override readonly max = input<number, NumberInput>(360, { transform: numberAttribute });

	public override readonly value = linkedSignal(() => [Math.round(this._picker.hue())]);

	public override readonly mutableDisabled = linkedSignal(() => this.disabled() || this._picker.mutableDisabled());

	constructor() {
		super();
		this.valueChange.subscribe(([hue]) => this._picker.setChannels({ hue }));

		// Captured, as the track changes the value in its own listener, before this element's.
		const stop = inject(Renderer2).listen(
			inject<ElementRef<HTMLElement>>(ElementRef).nativeElement,
			'pointerdown',
			(event: PointerEvent) => this._onPointerDown(event),
			{ capture: true },
		);
		inject(DestroyRef).onDestroy(() => {
			stop();
			this._picker.endDragOf(this);
		});
	}

	private _onPointerDown(event: PointerEvent): void {
		if (this.mutableDisabled()) return;
		// The track would move the handle for any button, and for a second finger beside the one that drags.
		if (event.button !== 0 || this._picker.isDragging()) {
			event.stopPropagation();
			// The browser captures a touch by itself, and the track moves the handle for a captured pointer.
			const target = event.target as Element;
			if (target.hasPointerCapture(event.pointerId)) target.releasePointerCapture(event.pointerId);
			return;
		}
		// First the focus: a code still typed is taken as its input is left, before the handle moves.
		this.thumbs().at(0)?.elementRef.nativeElement.focus({ preventScroll: true });
		this._picker.startDrag(event.pointerId, this);
	}

	/** A press beside the track and the handle is captured by neither: nothing would end its drag. */
	protected _endDragWithoutCapture(event: PointerEvent): void {
		if (!(event.target as Element).hasPointerCapture(event.pointerId)) this._picker.endDrag(event.pointerId);
	}
}
