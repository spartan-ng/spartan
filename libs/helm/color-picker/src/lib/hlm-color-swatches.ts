import type { BooleanInput } from '@angular/cdk/coercion';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck } from '@ng-icons/lucide';
import { BrnColorSwatch, BrnColorSwatches, injectBrnColorPicker } from '@spartan-ng/brain/color-picker';
import { HlmTooltip } from '@spartan-ng/helm/tooltip';
import { hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';

/** The ready colors of the picker; no color is a row of its own, with its name. */
@Component({
	selector: 'hlm-color-swatches',
	exportAs: 'hlmColorSwatches',
	imports: [BrnColorSwatch, BrnColorSwatches, HlmTooltip, NgIcon],
	providers: [provideIcons({ lucideCheck })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'block',
		'[attr.aria-label]': 'null',
		'[attr.aria-labelledby]': 'null',
	},
	template: `
		<div
			brnColorSwatches
			[aria-label]="ariaLabel()"
			[aria-labelledby]="ariaLabelledby()"
			[mixed]="mixed()"
			[class]="_computedClass()"
		>
			@for (option of _picker.swatches(); track $index) {
				@if (option.value === null) {
					<button
						#swatch="brnColorSwatch"
						[brnColorSwatch]="null"
						[aria-label]="option.label"
						class="spartan-color-swatch-none outline-foreground hover:bg-accent hover:text-accent-foreground col-span-full flex min-h-7 items-center gap-2 px-1.5 text-start text-sm focus-visible:outline-2 disabled:pointer-events-none disabled:opacity-50"
					>
						<ng-icon name="lucideCheck" class="text-[length:--spacing(4)]" [class.invisible]="!swatch.isChecked()" />
						{{ option.label }}
					</button>
				} @else {
					<button
						#swatch="brnColorSwatch"
						[brnColorSwatch]="option.value"
						[hlmTooltip]="option.label"
						class="spartan-color-swatch border-foreground/50 outline-foreground flex size-7 shrink-0 items-center justify-center border outline-offset-2 forced-color-adjust-none focus-visible:outline-2 disabled:pointer-events-none disabled:opacity-50"
						[style.background-color]="swatch.color()"
						[style.color]="swatch.foreground()"
					>
						@if (swatch.isChecked()) {
							<ng-icon name="lucideCheck" class="text-[length:--spacing(4)]" />
						}
					</button>
				}
			}
		</div>
	`,
})
export class HlmColorSwatches {
	protected readonly _picker = injectBrnColorPicker();

	public readonly userClass = input<ClassValue>('', { alias: 'class' });
	protected readonly _computedClass = computed(() =>
		hlm(
			'grid grid-cols-[repeat(auto-fill,max(--spacing(7),1.5rem))] justify-between gap-x-1.5 gap-y-2',
			this.userClass(),
		),
	);

	/**
	 * Whether the color is to go to several things with colors of their own, as to a selected text: no
	 * swatch is the chosen one until one is taken. For a page that writes the color at `picked`.
	 */
	public readonly mixed = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

	/** Accessibility label for the swatches. */
	public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

	/** ID of the element that labels the swatches. */
	public readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });
}
