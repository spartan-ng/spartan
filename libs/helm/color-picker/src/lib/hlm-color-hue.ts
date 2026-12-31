import { ChangeDetectionStrategy, Component } from '@angular/core';
import { BrnColorHue, BrnColorHueThumb } from '@spartan-ng/brain/color-picker';
import { BrnSliderTrack } from '@spartan-ng/brain/slider';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: 'hlm-color-hue',
	exportAs: 'hlmColorHue',
	imports: [BrnColorHueThumb, BrnSliderTrack],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnColorHue, inputs: ['id', 'aria-label', 'aria-labelledby'] }],
	template: `
		<div
			brnSliderTrack
			class="relative h-6 w-full before:absolute before:inset-x-0 before:inset-y-1.5 before:rounded-full before:bg-[linear-gradient(to_right,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)] rtl:before:bg-[linear-gradient(to_left,#f00,#ff0,#0f0,#0ff,#00f,#f0f,#f00)]"
		></div>
		<span
			brnColorHueThumb
			class="absolute block size-5 shrink-0 rounded-full border-2 border-white shadow-[0_0_0_1px_#000] outline-none select-none after:absolute after:-inset-1 focus-visible:shadow-[0_0_0_2px_#000,0_0_0_4px_#fff,0_0_0_5px_#000]"
		></span>
	`,
})
export class HlmColorHue {
	constructor() {
		classes(
			() =>
				'relative flex w-full shrink-0 touch-none items-center forced-color-adjust-none select-none data-disabled:pointer-events-none data-disabled:opacity-50',
		);
	}
}
