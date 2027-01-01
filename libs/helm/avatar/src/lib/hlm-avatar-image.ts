import { Directive, inject } from '@angular/core';
import { BrnAvatarImage } from '@spartan-ng/brain/avatar';
import { classes } from '@spartan-ng/helm/utils';

@Directive({
	selector: 'img[hlmAvatarImage]',
	exportAs: 'hlmAvatarImage',
	hostDirectives: [{ directive: BrnAvatarImage, inputs: ['hostStyles'] }],
	host: {
		'data-slot': 'avatar-image',
	},
})
export class HlmAvatarImage {
	public readonly canShow = inject(BrnAvatarImage).canShow;

	constructor() {
		classes(() => 'spartan-avatar-image absolute inset-0 aspect-square size-full object-cover');
	}
}
