import { Directive, input } from '@angular/core';

/**
 * Stands in for the Helm tooltip in specs. The real one loads `@spartan-ng/brain/tooltip`, whose type
 * re-export cannot be compiled with `isolatedModules`. The label stays readable as an attribute.
 */
@Directive({
	// eslint-disable-next-line @angular-eslint/directive-selector -- must match the real directive
	selector: '[hlmTooltip]',
	host: { '[attr.data-tooltip]': 'hlmTooltip()' },
})
export class HlmTooltip {
	public readonly hlmTooltip = input<string>('');
}

export const HlmTooltipImports = [HlmTooltip] as const;
