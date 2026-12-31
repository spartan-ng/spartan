import type { BooleanInput } from '@angular/cdk/coercion';
import {
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	forwardRef,
	inject,
	input,
	linkedSignal,
	output,
	type Signal,
	signal,
} from '@angular/core';
import { type ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { BrnFieldControl, provideBrnLabelable } from '@spartan-ng/brain/field';
import type { ChangeFn, TouchFn } from '@spartan-ng/brain/forms';
import {
	type BrnColorChannels,
	type BrnColorDescription,
	brnColorFromChannels,
	brnColorName,
	brnColorToChannels,
	type BrnColorValue,
	describeBrnColor,
	normalizeBrnColor,
	parseBrnColor,
} from './brn-color';
import { provideBrnColorPicker } from './brn-color-picker.token';

export const BRN_COLOR_PICKER_VALUE_ACCESSOR = {
	provide: NG_VALUE_ACCESSOR,
	useExisting: forwardRef(() => BrnColorPicker),
	multi: true,
};

/** A ready color with its name; the value `null` is the choice of no color. */
export interface BrnColorSwatchOption {
	value: BrnColorValue;
	label: string;
}

/** Where the handles stand until there is a color: the first move gives a full color. */
const START: BrnColorChannels = { hue: 0, saturation: 100, brightness: 100 };

/** The color of a picker and its form control; the parts inside it show and change it. */
@Directive({
	selector: '[brnColorPicker],brn-color-picker',
	exportAs: 'brnColorPicker',
	providers: [
		BRN_COLOR_PICKER_VALUE_ACCESSOR,
		provideBrnColorPicker(BrnColorPicker),
		provideBrnLabelable(BrnColorPicker),
	],
	hostDirectives: [BrnFieldControl],
	host: {
		'data-slot': 'color-picker',
		'[attr.data-disabled]': 'mutableDisabled() ? "" : null',
		'[attr.data-invalid]': '_invalid() ? "true" : null',
		'[attr.data-matches-spartan-invalid]': '_spartanInvalid() ? "true" : null',
		'[attr.data-dirty]': '_dirty() ? "true" : null',
		'[attr.data-touched]': '_touched() ? "true" : null',
		'(focusout)': '_onFocusOut($event)',
	},
})
export class BrnColorPicker implements ControlValueAccessor {
	private readonly _fieldControl = inject(BrnFieldControl);

	protected readonly _invalid = this._fieldControl.invalid;
	protected readonly _dirty = this._fieldControl.dirty;
	protected readonly _touched = this._fieldControl.touched;
	protected readonly _spartanInvalid = this._fieldControl.spartanInvalid;

	/** The color: a `#rrggbb` code, or `null` for none. A code that is no color counts as none. */
	public readonly valueInput = input<BrnColorValue | undefined>(undefined, { alias: 'value' });
	public readonly value = linkedSignal<BrnColorValue>(() => parseBrnColor(this.valueInput()));

	/** Whether the picker is disabled. */
	public readonly disabled = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

	/** @internal Disabled state that can be controlled internally or externally. */
	public readonly mutableDisabled = linkedSignal(() => this.disabled());

	/** The ready colors, with their names. */
	public readonly swatches = input<readonly BrnColorSwatchOption[]>([]);

	/** The name of no color, unless a swatch of the value `null` has one. */
	public readonly noneLabel = input<string>('No color');

	/** The name of a color that is none of the swatches, from its family and tone. */
	public readonly describeColor = input<(color: BrnColorDescription) => string>(brnColorName);

	/** Emits every change, also those while a handle is dragged. */
	public readonly valueChange = output<BrnColorValue>();

	/** Emits once a change is complete: at the end of a drag, or at once for any other change. */
	public readonly valueCommit = output<BrnColorValue>();

	/** Emits when a swatch or no color is clicked, also when it is the color already; not for an arrow. */
	public readonly picked = output<BrnColorValue>();

	private readonly _channels = linkedSignal<BrnColorValue, BrnColorChannels>({
		source: this.value,
		computation: (value, previous) => {
			const channels = previous?.value ?? START;
			if (value === null) return channels;
			const next = brnColorToChannels(value);
			// A gray has no hue and black no saturation either: the handles stay where they are.
			return {
				hue: next.saturation === 0 || next.brightness === 0 ? channels.hue : next.hue,
				saturation: next.brightness === 0 ? channels.saturation : next.saturation,
				brightness: next.brightness,
			};
		},
	});

	/** The hue from 0 to 360, kept while the color is black, white or a gray. */
	public readonly hue = computed(() => this._channels().hue);

	/** The saturation from 0 to 100, kept while the color is black. */
	public readonly saturation = computed(() => this._channels().saturation);

	/** The brightness from 0 to 100. */
	public readonly brightness = computed(() => this._channels().brightness);

	/** The code of the hue alone, at its full saturation and brightness. */
	public readonly hueColor = computed(() =>
		brnColorFromChannels({ hue: this.hue(), saturation: 100, brightness: 100 }),
	);

	/** The code as it is written, e.g. `#1A7F37`; empty for no color. */
	public readonly code = computed(() => this.value()?.toUpperCase() ?? '');

	/** The name of the color. */
	public readonly name = computed(() => this.nameOf(this.value()));

	/** The name of the color with its code, for a screen reader. */
	public readonly text = computed(() => this.textOf(this.value()));

	/** @internal The state of the overlay the parts are in, `null` without one. */
	public readonly overlayState = signal<'open' | 'closed' | null>(null);

	/** @internal The id of the button that opens the overlay the parts are in. */
	public readonly triggerId = signal<Signal<string> | null>(null);

	/** @internal The id a label of the picker is for. */
	public readonly labelableId = computed(() => this.triggerId()?.());

	/** @internal Changes with every color taken, also the one it is already: a text typed gives way. */
	public readonly revision = signal(0);

	private _dragStart: { value: BrnColorValue; pointerId: number; part: object } | null = null;
	private _remembered: { value: BrnColorValue; channels: BrnColorChannels } = { value: null, channels: START };
	private _onChange?: ChangeFn<BrnColorValue>;
	private _onTouched?: TouchFn;

	constructor() {
		// A part destroyed after the picker ends its drag then: there is nobody to tell any more.
		inject(DestroyRef).onDestroy(() => (this._dragStart = null));
	}

	/** The name of a color: its swatch's, or its description. */
	public nameOf(value: BrnColorValue): string {
		const swatch = this.swatches().find((option) => normalizeBrnColor(option.value) === value);
		if (swatch) return swatch.label;
		return value === null ? this.noneLabel() : this.describeColor()(describeBrnColor(value));
	}

	/** The name of a color with its code. */
	public textOf(value: BrnColorValue): string {
		return value === null ? this.nameOf(null) : `${this.nameOf(value)}, ${value.toUpperCase()}`;
	}

	/** Takes a color, or `null` for none; a code that is no color changes nothing. */
	public select(value: BrnColorValue | undefined): void {
		const color = normalizeBrnColor(value);
		if (this.mutableDisabled() || color === undefined) return;
		this.revision.update((revision) => revision + 1);
		this._setValue(color);
	}

	/** Moves the handles; the channels left out stay. */
	public setChannels(channels: Partial<BrnColorChannels>): void {
		// A handle still held when its overlay closed changes nothing any more.
		if (this.mutableDisabled() || this.overlayState() === 'closed') return;
		const next = { ...this._channels(), ...channels };
		this._setValue(brnColorFromChannels(next), next);
	}

	/** @internal The changes until `endDrag` are one. The drag is the pointer's: no other moves or ends it. */
	public startDrag(pointerId: number, part: object): void {
		if (!this.mutableDisabled()) this._dragStart = { value: this.value(), pointerId, part };
	}

	/** @internal Ends the drag of the pointer, or without one any drag. */
	public endDrag(pointerId?: number): void {
		if (!this.isDragging(pointerId)) return;
		const start = this._dragStart;
		this._dragStart = null;
		if (start && start.value !== this.value()) this.valueCommit.emit(this.value());
	}

	/** @internal Ends the drag the part has started: a part taken away never hears of the pointer's end. */
	public endDragOf(part: object): void {
		if (this._dragStart?.part === part) this.endDrag();
	}

	/** @internal Whether a handle is being dragged, by the pointer if one is given. */
	public isDragging(pointerId?: number): boolean {
		return this._dragStart !== null && (pointerId === undefined || this._dragStart.pointerId === pointerId);
	}

	/** @internal Keeps the color to come back to with `restore`, and the handles, which it does not tell for a gray. */
	public remember(): void {
		this._remembered = { value: this.value(), channels: this._channels() };
	}

	/** @internal Takes the color and the handles of `remember` back. */
	public restore(): void {
		this._dragStart = null;
		this._setValue(this._remembered.value, this._remembered.channels);
	}

	/** @internal */
	public touch(): void {
		this._onTouched?.();
	}

	/** CONTROL VALUE ACCESSOR */
	writeValue(value: BrnColorValue | undefined): void {
		this.value.set(parseBrnColor(value));
	}

	registerOnChange(fn: ChangeFn<BrnColorValue>): void {
		this._onChange = fn;
	}

	registerOnTouched(fn: TouchFn): void {
		this._onTouched = fn;
	}

	setDisabledState(isDisabled: boolean): void {
		this.mutableDisabled.set(isDisabled);
	}

	protected _onFocusOut(event: FocusEvent): void {
		const host = event.currentTarget as HTMLElement;
		// The focus on its way into the open overlay has not left the picker.
		if (this.overlayState() === 'open' || host.contains(event.relatedTarget as Node | null)) return;
		this.touch();
	}

	private _setValue(value: BrnColorValue, channels?: BrnColorChannels): void {
		const isSame = value === this.value();
		// Read first: a listener below may end the drag, which commits the color then.
		const isDragged = this.isDragging();
		this.value.set(value);
		if (channels) this._channels.set(channels);
		if (isSame) return;
		this._onChange?.(value);
		this.valueChange.emit(value);
		if (!isDragged) this.valueCommit.emit(value);
	}
}
