import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import {
	BrnColorArea,
	BrnColorAreaInput,
	BrnColorAreaThumb,
	injectBrnColorPicker,
} from '@spartan-ng/brain/color-picker';
import { classes } from '@spartan-ng/helm/utils';

@Component({
	selector: 'hlm-color-area',
	exportAs: 'hlmColorArea',
	imports: [BrnColorAreaInput, BrnColorAreaThumb],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnColorArea, inputs: ['aria-label', 'aria-labelledby'] }],
	host: { '[style.background-color]': '_picker.hueColor()' },
	template: `
		<div
			brnColorAreaThumb
			class="pointer-events-none absolute size-5 rounded-full border-2 border-white shadow-[0_0_0_1px_#000] has-focus-visible:shadow-[0_0_0_2px_#000,0_0_0_4px_#fff,0_0_0_5px_#000] data-empty:border-dashed"
		>
			<input
				brnColorAreaInput="saturation"
				class="sr-only"
				[aria-label]="saturationLabel()"
				[aria-roledescription]="roleDescription()"
			/>
			<input
				brnColorAreaInput="brightness"
				class="sr-only"
				[aria-label]="brightnessLabel()"
				[aria-roledescription]="roleDescription()"
			/>
		</div>
	`,
})
export class HlmColorArea {
	protected readonly _picker = injectBrnColorPicker();

	/** The name of the saturation, across the area. */
	public readonly saturationLabel = input<string>('Saturation');

	/** The name of the brightness, up the area. */
	public readonly brightnessLabel = input<string>('Brightness');

	/** What a screen reader calls the area. */
	public readonly roleDescription = input<string>('2D slider');

	constructor() {
		classes(
			() =>
				'spartan-color-area relative block h-36 w-full shrink-0 touch-none bg-[linear-gradient(to_top,#000,transparent),linear-gradient(to_right,#fff,transparent)] forced-color-adjust-none select-none data-disabled:pointer-events-none data-disabled:opacity-50 rtl:bg-[linear-gradient(to_top,#000,transparent),linear-gradient(to_left,#fff,transparent)]',
		);
	}
}
