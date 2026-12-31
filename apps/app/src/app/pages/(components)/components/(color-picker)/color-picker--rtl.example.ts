import { Directionality } from '@angular/cdk/bidi';
import { ChangeDetectionStrategy, Component, computed, effect, inject, signal, untracked } from '@angular/core';
import { BrnColorPicker } from '@spartan-ng/brain/color-picker';
import { HlmColorPickerImports } from '@spartan-ng/helm/color-picker';
import { TranslateService, Translations } from '../../../../shared/translate.service';

@Component({
	selector: 'spartan-color-picker-rtl-preview',
	imports: [BrnColorPicker, HlmColorPickerImports],
	providers: [Directionality],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'w-64',
		'[dir]': '_dir()',
	},
	template: `
		<div brnColorPicker class="flex flex-col gap-3" [(value)]="_value">
			<hlm-color-area
				[aria-label]="_t()['shade']"
				[saturationLabel]="_t()['saturation']"
				[brightnessLabel]="_t()['brightness']"
			/>
			<hlm-color-hue [aria-label]="_t()['hue']" />
			<hlm-color-code [label]="_t()['code']" [errorText]="_t()['error']" />
		</div>
	`,
})
export class ColorPickerRtlPreview {
	private readonly _directionality = inject(Directionality);
	private readonly _language = inject(TranslateService).language;
	protected readonly _value = signal<string | null>('#0969da');

	private readonly _translations: Translations = {
		en: {
			dir: 'ltr',
			values: {
				shade: 'Shade',
				saturation: 'Saturation',
				brightness: 'Brightness',
				hue: 'Hue',
				code: 'Code',
				error: 'Enter a code, e.g. #1A7F37.',
			},
		},
		ar: {
			dir: 'rtl',
			values: {
				shade: 'درجة اللون',
				saturation: 'التشبع',
				brightness: 'السطوع',
				hue: 'اللون',
				code: 'الرمز',
				error: 'أدخل رمزًا، مثل ‎#1A7F37.',
			},
		},
		he: {
			dir: 'rtl',
			values: {
				shade: 'גוון',
				saturation: 'רוויה',
				brightness: 'בהירות',
				hue: 'צבע',
				code: 'קוד',
				error: 'הזינו קוד, למשל ‎#1A7F37.',
			},
		},
	};

	private readonly _translation = computed(() => this._translations[this._language()]);
	protected readonly _t = computed(() => this._translation().values);
	protected readonly _dir = computed(() => this._translation().dir);

	constructor() {
		effect(() => {
			const dir = this._dir();
			untracked(() => this._directionality.valueSignal.set(dir));
		});
	}
}
