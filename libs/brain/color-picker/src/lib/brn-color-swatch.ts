import type { BooleanInput } from '@angular/cdk/coercion';
import { booleanAttribute, computed, Directive, ElementRef, inject, input } from '@angular/core';
import { brnColorForeground, type BrnColorValue, normalizeBrnColor } from './brn-color';
import { injectBrnColorPicker } from './brn-color-picker.token';
import { injectBrnColorSwatches } from './brn-color-swatches.token';

/** A ready color to choose, or the choice of no color. */
@Directive({
	selector: 'button[brnColorSwatch]',
	exportAs: 'brnColorSwatch',
	host: {
		type: 'button',
		role: 'radio',
		'data-slot': 'color-swatch',
		'[tabindex]': '_swatches.tabStop() === this ? 0 : -1',
		'[disabled]': 'isDisabled()',
		'[attr.aria-checked]': 'isChecked()',
		'[attr.aria-label]': 'label()',
		'[attr.data-state]': 'isChecked() ? "checked" : "unchecked"',
		'[attr.data-disabled]': 'isDisabled() ? "" : null',
		'(click)': '_onClick()',
	},
})
export class BrnColorSwatch {
	protected readonly _picker = injectBrnColorPicker();
	protected readonly _swatches = injectBrnColorSwatches();

	/** @internal */
	public readonly element = inject<ElementRef<HTMLButtonElement>>(ElementRef).nativeElement;

	/** The color, or `null` for no color. A swatch whose code is no color cannot be chosen. */
	// Not `required`: the group reads its swatches while the last of them are still without inputs.
	public readonly value = input<BrnColorValue | undefined>(undefined, { alias: 'brnColorSwatch' });

	/** Whether the swatch is disabled. */
	public readonly disabled = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

	/** The name of the swatch; without it the picker's name of the color and its code. */
	public readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

	/** The color as the picker keeps it, `undefined` for a code that is no color. */
	public readonly color = computed(() => normalizeBrnColor(this.value()));

	/** Black or white, whichever is easier to see on the swatch. */
	public readonly foreground = computed(() => {
		const color = this.color();
		return color ? brnColorForeground(color) : null;
	});

	/** Whether the swatch is disabled, on its own or with the picker. */
	public readonly isDisabled = computed(
		() => this.disabled() || this._picker.mutableDisabled() || this.color() === undefined,
	);

	/** Whether the swatch is the color of the picker. */
	public readonly isChecked = computed(() => !this._swatches.mixed() && this.color() === this._picker.value());

	/** The name of the swatch. */
	public readonly label = computed(() => {
		const color = this.color();
		return this.ariaLabel() ?? (color === undefined ? null : this._picker.textOf(color));
	});

	/** @internal Chooses the swatch and gives it the focus. */
	public choose(): void {
		// Not every browser gives a clicked button the focus.
		this.element.focus();
		this._swatches.mixed.set(false);
		this._picker.select(this.color());
	}

	protected _onClick(): void {
		this.choose();
		this._picker.picked.emit(this._picker.value());
	}
}
