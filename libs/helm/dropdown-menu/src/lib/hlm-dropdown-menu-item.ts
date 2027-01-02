import { Directionality } from '@angular/cdk/bidi';
import { type BooleanInput } from '@angular/cdk/coercion';
import { CdkMenuItem, CdkMenuTrigger } from '@angular/cdk/menu';
import { booleanAttribute, DestroyRef, Directive, ElementRef, inject, input, Renderer2 } from '@angular/core';
import { classes } from '@spartan-ng/helm/utils';
import { HlmDropdownMenuFocusOnHover } from './hlm-dropdown-menu-focus-on-hover';

@Directive({
	selector: '[hlmDropdownMenuItem],hlm-dropdown-menu-item',
	exportAs: 'hlmDropdownMenuItem',
	hostDirectives: [
		{
			directive: CdkMenuItem,
			inputs: ['cdkMenuItemDisabled: disabled'],
			outputs: ['cdkMenuItemTriggered: triggered'],
		},
		HlmDropdownMenuFocusOnHover,
	],
	host: {
		'data-slot': 'dropdown-menu-item',
		'[attr.disabled]': 'null',
		'[attr.data-disabled]': 'disabled() ? "" : null',
		'[attr.data-variant]': 'variant()',
		'[attr.data-inset]': 'inset() ? "" : null',
	},
})
export class HlmDropdownMenuItem {
	public readonly disabled = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

	public readonly variant = input<'default' | 'destructive'>('default');

	public readonly inset = input<boolean, BooleanInput>(false, {
		transform: booleanAttribute,
	});

	constructor() {
		// Keep disabled items focusable for CDK, but intercept clicks before consumer listeners run.
		const renderer = inject(Renderer2);
		const element = inject(ElementRef).nativeElement;
		const destroyRef = inject(DestroyRef);
		const blockDisabled = (event: Event) => {
			if (this.disabled()) {
				event.preventDefault();
				event.stopImmediatePropagation();
			}
		};
		destroyRef.onDestroy(renderer.listen(element, 'click', blockDisabled, { capture: true }));

		// Submenu triggers also open directly on hover and keyboard events.
		if (inject(CdkMenuTrigger, { self: true, optional: true })) {
			const direction = inject(Directionality);
			destroyRef.onDestroy(renderer.listen(element, 'mouseenter', blockDisabled, { capture: true }));
			const onKeydown = (event: KeyboardEvent) => {
				const forward = direction.value === 'rtl' ? 'ArrowLeft' : 'ArrowRight';
				if (event.key === forward || event.key === 'Enter' || event.key === ' ') {
					blockDisabled(event);
				}
			};
			destroyRef.onDestroy(renderer.listen(element, 'keydown', onKeydown, { capture: true }));
		}

		classes(
			() =>
				'spartan-dropdown-menu-item group/dropdown-menu-item relative flex w-full cursor-default items-center outline-hidden select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_ng-icon]:pointer-events-none [&_ng-icon]:shrink-0',
		);
	}
}
