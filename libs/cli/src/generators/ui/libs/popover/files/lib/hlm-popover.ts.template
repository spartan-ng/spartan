import { Directive } from '@angular/core';
import { BrnPopover } from '@spartan-ng/brain/popover';

@Directive({
	selector: '[hlmPopover],hlm-popover',
	exportAs: 'hlmPopover',
	hostDirectives: [
		{
			directive: BrnPopover,
			inputs: [
				'align',
				'aria-modal',
				'attachTo',
				'autoFocus',
				'closeOnOutsidePointerEvents',
				'lockedPosition',
				'offsetX',
				'push',
				'restoreFocus',
				'scrollStrategy',
				'sideOffset',
				'state',
				'viewportMargin',
			],
			outputs: ['stateChanged', 'closed'],
		},
	],
	host: { 'data-slot': 'popover' },
})
export class HlmPopover {}
