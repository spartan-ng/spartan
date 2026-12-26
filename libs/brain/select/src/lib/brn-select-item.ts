import { Highlightable } from '@angular/cdk/a11y';
import { BooleanInput } from '@angular/cdk/coercion';
import { isPlatformBrowser } from '@angular/common';
import { booleanAttribute, computed, Directive, ElementRef, inject, input, PLATFORM_ID, signal } from '@angular/core';
import { stringifyAsLabel } from '@spartan-ng/brain/core';
import { provideBrnSelectItem } from './brn-select-item.token';
import { injectBrnSelectBase } from './brn-select.token';

@Directive({
	selector: '[brnSelectItem]',
	exportAs: 'brnSelectItem',
	providers: [provideBrnSelectItem(BrnSelectItem)],
	host: {
		role: 'option',
		'[id]': 'id()',
		'[attr.data-highlighted]': '_highlighted() ? "" : null',
		'[attr.data-value]': 'value()',
		'[attr.aria-selected]': 'active()',
		'[attr.aria-disabled]': 'disabled',
		'[attr.data-disabled]': 'disabled ? "" : null',
		'(click)': 'select()',
		'(mouseenter)': 'activate()',
		'(mousedown)': 'onMouseDown($event)',
	},
})
export class BrnSelectItem<T> implements Highlightable {
	private static _id = 0;

	private readonly _platform = inject(PLATFORM_ID);

	private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

	/** Access the select component */
	private readonly _select = injectBrnSelectBase<T>();

	/** A unique id for the item */
	public readonly id = input<string>(`brn-select-item-${++BrnSelectItem._id}`);

	/** The value this item represents. */
	public readonly value = input.required<T>();
	// eslint-disable-next-line @typescript-eslint/naming-convention
	public readonly _disabled = input<boolean, BooleanInput>(false, {
		alias: 'disabled',
		transform: booleanAttribute,
	});

	/** Expose disabled as a value - used by the Highlightable interface */
	public get disabled() {
		return this._disabled() || this._select.disabledState();
	}

	/** Whether the item is selected. */
	public readonly active = computed(() => this._select.isSelected(this.value()));

	protected readonly _highlighted = signal(false);

	private _activatedByPointer = false;

	public setActiveStyles(): void {
		this._highlighted.set(true);

		// ensure the item is in view
		if (!this._activatedByPointer && isPlatformBrowser(this._platform)) {
			this._elementRef.nativeElement.scrollIntoView({ block: 'nearest' });
		}
	}

	public setInactiveStyles(): void {
		this._highlighted.set(false);
	}

	public getLabel(): string {
		const value = this.value();
		const itemToString = this._select.itemToString();

		// Without itemToString, an object value with no usable label or value would be matched as JSON,
		// so no typed letter could ever match. Use the rendered option text for the type-ahead instead.
		// null and undefined count as missing, the same as in stringifyAsLabel.
		if (!itemToString && value && typeof value === 'object') {
			const { label, value: innerValue } = value as { label?: unknown; value?: unknown };
			if (label == null && innerValue == null) {
				return this._elementRef.nativeElement.textContent?.trim() ?? '';
			}
		}

		return stringifyAsLabel(value, itemToString);
	}

	protected select(): void {
		if (this.disabled) {
			return;
		}

		this._select.keyManager.setActiveItem(this);
		this._select.select(this.value());
	}

	protected activate(): void {
		if (this.disabled) {
			return;
		}

		this._activatedByPointer = true;
		this._select.keyManager.setActiveItem(this);
		this._activatedByPointer = false;
	}

	/** Prevent the press from moving DOM focus off the trigger (aria-activedescendant model). */
	protected onMouseDown(event: MouseEvent): void {
		event.preventDefault();
	}
}
