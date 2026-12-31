import { Directionality } from '@angular/cdk/bidi';
import { computed, DestroyRef, Directive, ElementRef, inject, input, signal } from '@angular/core';
import type { BrnColorAreaInput } from './brn-color-area-input';
import { provideBrnColorArea } from './brn-color-area.token';
import { injectBrnColorPicker } from './brn-color-picker.token';

/** A channel of the area: the saturation goes across it, the brightness up. */
export type BrnColorAreaChannel = 'saturation' | 'brightness';

/**
 * The field of a hue's saturations and brightnesses, a slider of two dimensions. For the keyboard
 * and a screen reader it is a group of two range inputs, of which one at a time is a tab stop, as in
 * https://react-spectrum.adobe.com/react-aria/ColorArea.html
 */
@Directive({
	selector: '[brnColorArea]',
	exportAs: 'brnColorArea',
	providers: [provideBrnColorArea(BrnColorArea)],
	host: {
		role: 'group',
		'data-slot': 'color-area',
		'[attr.dir]': '_direction()',
		'[attr.aria-label]': 'ariaLabel()',
		'[attr.aria-labelledby]': 'ariaLabelledby()',
		'[attr.aria-disabled]': '_picker.mutableDisabled() ? "true" : null',
		'[attr.data-disabled]': '_picker.mutableDisabled() ? "" : null',
		'(pointerdown)': '_onPointerDown($event)',
		'(pointermove)': '_onPointerMove($event)',
		'(lostpointercapture)': '_picker.endDrag($event.pointerId)',
		'(keydown)': '_onKeydown($event)',
		'(focusout)': 'isChangedByKey.set(false)',
	},
})
export class BrnColorArea {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
	protected readonly _picker = injectBrnColorPicker();
	protected readonly _direction = inject(Directionality).valueSignal;

	/** Accessibility label for the area. */
	public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

	/** ID of the element that labels the area. */
	public readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });

	/** @internal The channel whose input is the tab stop: the one moved last. */
	public readonly channel = signal<BrnColorAreaChannel>('saturation');

	/** @internal Whether the last change came from a key: then only its channel is read out. */
	public readonly isChangedByKey = signal(false);

	/** @internal The inputs of the area. */
	public readonly inputs = signal<readonly BrnColorAreaInput[]>([]);

	/** @internal */
	public readonly isRtl = computed(() => this._direction() === 'rtl');

	constructor() {
		inject(DestroyRef).onDestroy(() => this._picker.endDragOf(this));
	}

	/** @internal */
	public addInput(input: BrnColorAreaInput): void {
		this.inputs.update((inputs) => [...inputs, input]);
	}

	/** @internal */
	public removeInput(input: BrnColorAreaInput): void {
		this.inputs.update((inputs) => inputs.filter((other) => other !== input));
	}

	protected _onPointerDown(event: PointerEvent): void {
		if (this._picker.mutableDisabled() || event.button !== 0) return;
		// One pointer at a time: a second finger moves nothing, here or on the hue.
		if (this._picker.isDragging()) return;
		// The input takes the focus instead of what is under the pointer.
		event.preventDefault();
		this._focus(this.channel());
		this.isChangedByKey.set(false);
		this._element.setPointerCapture(event.pointerId);
		this._picker.startDrag(event.pointerId, this);
		this._moveTo(event);
	}

	protected _onPointerMove(event: PointerEvent): void {
		if (this._picker.isDragging(event.pointerId) && this._element.hasPointerCapture(event.pointerId)) {
			this._moveTo(event);
		}
	}

	protected _onKeydown(event: KeyboardEvent): void {
		// A range input would submit the form around the picker, with Shift too.
		if (event.key === 'Enter') event.preventDefault();
		if (this._picker.mutableDisabled() || event.ctrlKey || event.altKey || event.metaKey) return;

		const step = event.shiftKey ? 10 : 1;
		const forward = this.isRtl() ? -step : step;
		switch (event.key) {
			case 'ArrowLeft':
				this._step('saturation', -forward);
				break;
			case 'ArrowRight':
				this._step('saturation', forward);
				break;
			case 'ArrowDown':
				this._step('brightness', -step);
				break;
			case 'ArrowUp':
				this._step('brightness', step);
				break;
			case 'PageDown':
				this._step('brightness', -10);
				break;
			case 'PageUp':
				this._step('brightness', 10);
				break;
			case 'Home':
				this._step(this.channel(), -100);
				break;
			case 'End':
				this._step(this.channel(), 100);
				break;
			default:
				return;
		}
		event.preventDefault();
	}

	private _step(channel: BrnColorAreaChannel, delta: number): void {
		this._focus(channel);
		this.isChangedByKey.set(true);
		this._picker.setChannels({ [channel]: clamp(this._picker[channel]() + delta) });
	}

	private _focus(channel: BrnColorAreaChannel): void {
		this.inputs()
			.find((input) => input.channel() === channel)
			?.focus();
	}

	private _moveTo(event: PointerEvent): void {
		const { left, right, top, width, height } = this._element.getBoundingClientRect();
		const across = this.isRtl() ? right - event.clientX : event.clientX - left;
		this._picker.setChannels({
			saturation: clamp((across / width) * 100),
			brightness: clamp(100 - ((event.clientY - top) / height) * 100),
		});
	}
}

function clamp(value: number): number {
	return Math.min(100, Math.max(0, value));
}
