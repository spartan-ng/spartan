import { computed, DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';
import type { BrnColorAreaChannel } from './brn-color-area';
import { injectBrnColorArea } from './brn-color-area.token';
import { injectBrnColorPicker } from './brn-color-picker.token';

/** One of the two range inputs of a color area, for the keyboard and a screen reader. */
@Directive({
	selector: 'input[brnColorAreaInput]',
	exportAs: 'brnColorAreaInput',
	host: {
		type: 'range',
		min: '0',
		max: '100',
		step: '1',
		'data-slot': 'color-area-input',
		'[value]': '_value()',
		'[disabled]': '_picker.mutableDisabled()',
		'[attr.tabindex]': '_area.channel() === channel() ? 0 : -1',
		'[attr.aria-label]': 'ariaLabel()',
		'[attr.aria-roledescription]': 'roleDescription()',
		'[attr.aria-orientation]': 'channel() === "brightness" ? "vertical" : "horizontal"',
		'[attr.aria-valuetext]': '_valueText()',
		'(focus)': '_area.channel.set(channel())',
		'(input)': '_onInput()',
	},
})
export class BrnColorAreaInput {
	private readonly _element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	protected readonly _picker = injectBrnColorPicker();
	protected readonly _area = injectBrnColorArea();

	/** The channel of the input. */
	public readonly channel = input.required<BrnColorAreaChannel>({ alias: 'brnColorAreaInput' });

	/** The name of the channel. */
	public readonly ariaLabel = input.required<string>({ alias: 'aria-label' });

	/** What a screen reader calls the input instead of a slider. */
	public readonly roleDescription = input<string>('2D slider', { alias: 'aria-roledescription' });

	protected readonly _value = computed(() => Math.round(this._picker[this.channel()]()));

	protected readonly _valueText = computed(() => {
		if (this._picker.value() === null) return this._picker.name();
		if (this._area.isChangedByKey()) return `${this._value()}%, ${this._picker.name()}`;
		const channels = this._area.inputs().map((input) => `${input.ariaLabel()}: ${input._value()}%`);
		return [...channels, this._picker.text()].join(', ');
	});

	constructor() {
		this._area.addInput(this);
		inject(DestroyRef).onDestroy(() => this._area.removeInput(this));
	}

	/** @internal */
	public focus(): void {
		this._element.focus({ preventScroll: true });
	}

	/** A screen reader moves a range input without a key. */
	protected _onInput(): void {
		this._picker.setChannels({ [this.channel()]: this._element.valueAsNumber });
	}
}
