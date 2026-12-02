import { Component, input } from '@angular/core';

/**
 * Stands in for the docs' "Open in StackBlitz" button in page specs. The real button loads
 * `@spartan-ng/brain/tooltip`, whose type re-export cannot be compiled with `isolatedModules`.
 */
@Component({
	selector: 'spartan-stackblitz-button',
	template: '',
})
export class OpenInStackBlitzButton {
	public readonly code = input<string | null | undefined>();
}
