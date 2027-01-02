import { Directive, ElementRef, inject, linkedSignal } from '@angular/core';
import { parseBrnColor } from './brn-color';
import { injectBrnColorPicker } from './brn-color-picker.token';

/**
 * The code of a picker's color as text. What is typed is taken with Enter or when the input is left:
 * a code changes the color, anything else stays in the input, marked as invalid.
 */
@Directive({
	selector: 'input[brnColorInput]',
	exportAs: 'brnColorInput',
	host: {
		type: 'text',
		autocomplete: 'off',
		spellcheck: 'false',
		'data-slot': 'color-input',
		'[value]': '_text()',
		'[disabled]': '_picker.mutableDisabled()',
		'[attr.aria-invalid]': 'invalid() ? "true" : null',
		'(input)': '_onInput()',
		'(change)': '_takeCode()',
		'(keydown)': '_onKeydown($event)',
	},
})
export class BrnColorInput {
	private readonly _element = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
	protected readonly _picker = injectBrnColorPicker();

	/** What the text gives way to: a change of the color, and a color taken again. */
	private readonly _source = () => ({
		code: this._picker.code(),
		revision: this._picker.revision(),
	});

	protected readonly _text = linkedSignal({
		source: this._source,
		computation: ({ code }) => code,
	});

	private readonly _invalid = linkedSignal({ source: this._source, computation: () => false });

	/** Whether the text is no color. */
	public readonly invalid = this._invalid.asReadonly();

	protected _onInput(): void {
		this._text.set(this._element.value);
		this._invalid.set(false);
	}

	protected _onKeydown(event: KeyboardEvent): void {
		// Not `keydown.enter`: the browser submits a form with Shift+Enter too.
		if (event.key !== 'Enter') return;
		// Enter takes the code; it does not submit the form around the picker.
		event.preventDefault();
		this._takeCode();
	}

	/** The `change` of an input left after Enter takes the same text again, which changes nothing. */
	protected _takeCode(): void {
		// The browser also reports the text left behind when a closing overlay takes the input away.
		if (this._picker.overlayState() === 'closed') return;
		const text = this._element.value.trim();
		const color = parseBrnColor(text);
		if (color) this._picker.select(color);
		else this._invalid.set(text !== '' || this._picker.value() !== null);
	}
}
