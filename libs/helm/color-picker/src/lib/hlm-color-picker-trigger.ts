import type { BooleanInput } from '@angular/cdk/coercion';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronDown } from '@ng-icons/lucide';
import { injectBrnColorPicker } from '@spartan-ng/brain/color-picker';
import { BrnFieldControl, BrnFieldControlDescribedBy } from '@spartan-ng/brain/field';
import { type ButtonVariants, HlmButton } from '@spartan-ng/helm/button';
import { HlmPopoverTrigger } from '@spartan-ng/helm/popover';
import { hlm } from '@spartan-ng/helm/utils';
import type { ClassValue } from 'cn';
import { HlmColorSample } from './hlm-color-sample';

/** The button of a color picker: a sample of the color and its code, or the content given instead. */
@Component({
	selector: 'hlm-color-picker-trigger',
	exportAs: 'hlmColorPickerTrigger',
	imports: [BrnFieldControlDescribedBy, HlmButton, HlmColorSample, HlmPopoverTrigger, NgIcon],
	providers: [provideIcons({ lucideChevronDown })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'data-slot': 'color-picker-trigger',
		'[attr.aria-label]': 'null',
		'[attr.aria-labelledby]': 'null',
	},
	template: `
		<button
			[id]="buttonId()"
			type="button"
			hlmBtn
			[variant]="variant()"
			hlmPopoverTrigger
			brnFieldControlDescribedBy
			[attr.aria-label]="ariaLabel()"
			[attr.aria-labelledby]="ariaLabelledby()"
			[aria-describedby]="_textId()"
			[class]="_computedClass()"
			[disabled]="_picker.mutableDisabled()"
			[attr.aria-invalid]="_spartanInvalid() ? 'true' : null"
			[attr.data-invalid]="_invalid() ? 'true' : null"
			[attr.data-touched]="_touched() ? 'true' : null"
			[attr.data-dirty]="_dirty() ? 'true' : null"
			[attr.data-matches-spartan-invalid]="_spartanInvalid() ? 'true' : null"
		>
			<span class="flex min-w-0 items-center gap-2">
				<hlm-color-sample [color]="_picker.value()" />
				<!-- A screen reader reads the text instead of the code; a label hides both, so the text describes it too. -->
				<span class="truncate">
					<ng-content>
						<span aria-hidden="true">{{ _picker.code() || _picker.name() }}</span>
					</ng-content>
				</span>
				&ngsp;
				<span [id]="_textId()" class="sr-only">{{ _picker.text() }}</span>
			</span>
			@if (showTrigger()) {
				<ng-icon name="lucideChevronDown" class="text-muted-foreground" />
			}
		</button>
	`,
})
export class HlmColorPickerTrigger {
	private static _nextId = 0;

	private readonly _fieldControl = inject(BrnFieldControl);
	protected readonly _picker = injectBrnColorPicker();

	protected readonly _invalid = this._fieldControl.invalid;
	protected readonly _dirty = this._fieldControl.dirty;
	protected readonly _touched = this._fieldControl.touched;
	protected readonly _spartanInvalid = computed(() => this.forceInvalid() || this._fieldControl.spartanInvalid());

	public readonly userClass = input<ClassValue>('', { alias: 'class' });
	protected readonly _computedClass = computed(() => hlm('justify-between font-normal', this.userClass()));

	/** The id of the button, for a label. */
	public readonly buttonId = input<string>(`hlm-color-picker-${++HlmColorPickerTrigger._nextId}`);

	/** The name of the button; without it a label of the field names it, or its content. */
	public readonly ariaLabel = input<string | null>(null, { alias: 'aria-label' });

	/** ID of the element that labels the button. */
	public readonly ariaLabelledby = input<string | null>(null, { alias: 'aria-labelledby' });

	/** Forces the invalid state visually, regardless of form control state. */
	public readonly forceInvalid = input<boolean, BooleanInput>(false, {
		transform: booleanAttribute,
	});

	public readonly variant = input<ButtonVariants['variant']>('outline');

	public readonly showTrigger = input<boolean, BooleanInput>(true, { transform: booleanAttribute });

	protected readonly _textId = computed(() => `${this.buttonId()}-text`);

	constructor() {
		this._picker.triggerId.set(this.buttonId);
	}
}
