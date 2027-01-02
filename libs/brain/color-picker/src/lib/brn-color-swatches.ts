import { Directionality } from '@angular/cdk/bidi';
import type { BooleanInput } from '@angular/cdk/coercion';
import { booleanAttribute, computed, contentChildren, Directive, inject, input, linkedSignal } from '@angular/core';
import { injectBrnColorPicker } from './brn-color-picker.token';
import { BrnColorSwatch } from './brn-color-swatch';
import { provideBrnColorSwatches } from './brn-color-swatches.token';

/**
 * The ready colors of a picker, a radio group: the arrows choose, and the group is one tab stop.
 * Left and right follow the order of the swatches, up and down the rows as they are on the screen.
 */
@Directive({
	selector: '[brnColorSwatches]',
	exportAs: 'brnColorSwatches',
	providers: [provideBrnColorSwatches(BrnColorSwatches)],
	host: {
		role: 'radiogroup',
		'data-slot': 'color-swatches',
		'[attr.aria-label]': 'ariaLabel()',
		'[attr.aria-labelledby]': 'ariaLabelledby()',
		'[attr.aria-disabled]': '_picker.mutableDisabled() ? "true" : null',
		'[attr.data-disabled]': '_picker.mutableDisabled() ? "" : null',
		'(keydown)': '_onKeydown($event)',
	},
})
export class BrnColorSwatches {
	protected readonly _picker = injectBrnColorPicker();
	private readonly _direction = inject(Directionality).valueSignal;

	/** Accessibility label for the swatches. */
	public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

	/** ID of the element that labels the swatches. */
	public readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });

	/**
	 * Whether the color is to go to several things with colors of their own, as to a selected text: no
	 * swatch is the chosen one until one is taken. For a page that writes the color at `picked`, as the
	 * picker keeps one color and gives no other back.
	 */
	public readonly mixedInput = input<boolean, BooleanInput>(false, {
		alias: 'mixed',
		transform: booleanAttribute,
	});
	/** @internal */
	public readonly mixed = linkedSignal(() => this.mixedInput());

	/** The swatches in the order of the document. */
	private readonly _swatches = contentChildren(BrnColorSwatch, { descendants: true });

	private readonly _enabled = computed(() => this._swatches().filter((swatch) => !swatch.isDisabled()));

	/** @internal The swatch the Tab key goes to: the chosen one, or else the first. */
	public readonly tabStop = computed(
		() => this._enabled().find((swatch) => swatch.isChecked()) ?? this._enabled().at(0),
	);

	protected _onKeydown(event: KeyboardEvent): void {
		if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
		const current = this._swatches().find((swatch) => swatch.element === event.target);
		if (!current) return;

		const isRtl = this._direction() === 'rtl';
		let next: BrnColorSwatch | undefined;
		switch (event.key) {
			case 'ArrowLeft':
				next = this._beside(current, isRtl ? 1 : -1);
				break;
			case 'ArrowRight':
				next = this._beside(current, isRtl ? -1 : 1);
				break;
			case 'ArrowUp':
				next = this._inNextRow(current, -1);
				break;
			case 'ArrowDown':
				next = this._inNextRow(current, 1);
				break;
			case 'Home':
				next = this._enabled().at(0);
				break;
			case 'End':
				next = this._enabled().at(-1);
				break;
			default:
				return;
		}
		event.preventDefault();
		next?.choose();
	}

	/** The next swatch that can be chosen, from the last one round to the first. */
	private _beside(current: BrnColorSwatch, step: 1 | -1): BrnColorSwatch | undefined {
		const enabled = this._enabled();
		return enabled.at((enabled.indexOf(current) + step) % enabled.length);
	}

	/** The swatch nearest to the current one in the next row that has one to choose. */
	private _inNextRow(current: BrnColorSwatch, step: 1 | -1): BrnColorSwatch | undefined {
		const from = current.element.getBoundingClientRect();
		const beyond = this._enabled()
			.map((swatch) => ({ swatch, rect: swatch.element.getBoundingClientRect() }))
			.filter(({ rect }) => (middle(rect) - middle(from)) * step > 0 && !areInOneRow(rect, from))
			.sort((one, other) => (middle(one.rect) - middle(other.rect)) * step);
		const nearest = beyond.at(0);
		if (!nearest) return undefined;

		const isRtl = this._direction() === 'rtl';
		const aside = (rect: DOMRect) => Math.abs(isRtl ? rect.right - from.right : rect.left - from.left);
		return beyond
			.filter(({ rect }) => areInOneRow(rect, nearest.rect))
			.sort((one, other) => aside(one.rect) - aside(other.rect))
			.at(0)?.swatch;
	}
}

function middle({ top, height }: DOMRect): number {
	return top + height / 2;
}

/** Whether two swatches, also of different heights, are side by side: more than half of the lower one is. */
function areInOneRow(one: DOMRect, other: DOMRect): boolean {
	const shared = Math.min(one.bottom, other.bottom) - Math.max(one.top, other.top);
	return shared > Math.min(one.height, other.height) / 2;
}
