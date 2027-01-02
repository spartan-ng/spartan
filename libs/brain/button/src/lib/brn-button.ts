import type { BooleanInput, NumberInput } from '@angular/cdk/coercion';
import { booleanAttribute, Directive, ElementRef, HOST_TAG_NAME, inject, input, numberAttribute } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { filter } from 'rxjs/operators';

@Directive({
	selector: 'a[brnButton], button[brnButton]',
	exportAs: 'brnButton',
	host: {
		'[attr.disabled]': '!_isAnchor && disabled() || null',
		'[attr.data-disabled]': 'disabled() || null',
		'[attr.tabindex]': 'disabled() ? -1 : tabIndex()',
	},
})
export class BrnButton {
	public readonly disabled = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

	/**
	 * Tab index set by the user in the template, preserved while enabled.
	 * Read as an input rather than from the live DOM so the template value
	 * (static or bound) is the source of truth. Null when not set, which
	 * removes the attribute and keeps the native default.
	 */
	public readonly tabIndex = input<number | null, NumberInput | null>(null, {
		alias: 'tabindex',
		transform: (value) => (value == null ? null : numberAttribute(value)),
	});

	protected readonly _isAnchor = inject(HOST_TAG_NAME) === 'a';
	private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

	constructor() {
		if (this._isAnchor) {
			fromEvent(this._elementRef.nativeElement, 'click')
				.pipe(
					filter(() => this.disabled()),
					takeUntilDestroyed(),
				)
				.subscribe((event: Event) => {
					event.preventDefault();
					event.stopImmediatePropagation();
				});
		}
	}
}
