import { Directive } from '@angular/core';
import { BrnColorClear } from '@spartan-ng/brain/color-picker';
import { HlmButton, provideBrnButtonConfig } from '@spartan-ng/helm/button';

@Directive({
	selector: 'button[hlmColorClear]',
	exportAs: 'hlmColorClear',
	providers: [provideBrnButtonConfig({ variant: 'outline', size: 'sm' })],
	// The last one has the last word on `disabled`: the button would set it by its own input.
	hostDirectives: [{ directive: HlmButton, inputs: ['variant', 'size'] }, BrnColorClear],
	host: { 'data-slot': 'color-clear' },
})
export class HlmColorClear {}
