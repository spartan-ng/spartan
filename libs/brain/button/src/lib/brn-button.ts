import type { BooleanInput } from '@angular/cdk/coercion';
import { booleanAttribute, Directive, effect, ElementRef, HOST_TAG_NAME, inject, input } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { fromEvent } from 'rxjs';
import { filter } from 'rxjs/operators';

@Directive({
	selector: 'a[brnButton], button[brnButton]',
	exportAs: 'brnButton',
	host: {
		'[attr.disabled]': '!_isAnchor && disabled() || null',
		'[attr.data-disabled]': 'disabled() || null',
	},
})
export class BrnButton {
	public readonly disabled = input<boolean, BooleanInput>(false, { transform: booleanAttribute });
	protected readonly _isAnchor = inject(HOST_TAG_NAME) === 'a';
	private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
	// Capture any tabindex set by the user (e.g. tabindex="-1") so it can be
	// restored when the button is enabled. A host binding returning undefined
	// would remove the attribute instead of preserving it.
	private readonly _tabIndex = this._elementRef.nativeElement.getAttribute('tabindex');

	constructor() {
		effect(() => {
			const element = this._elementRef.nativeElement;
			if (this.disabled()) {
				element.setAttribute('tabindex', '-1');
			} else if (this._tabIndex !== null) {
				element.setAttribute('tabindex', this._tabIndex);
			} else {
				element.removeAttribute('tabindex');
			}
		});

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
