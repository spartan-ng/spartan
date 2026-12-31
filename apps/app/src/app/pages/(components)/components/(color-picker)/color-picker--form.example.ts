import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { form, FormField, FormRoot, required } from '@angular/forms/signals';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmColorPickerImports } from '@spartan-ng/helm/color-picker';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';

@Component({
	selector: 'spartan-color-picker-form',
	imports: [HlmColorPickerImports, HlmPopoverImports, FormRoot, FormField, HlmButtonImports, HlmFieldImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'w-full max-w-xs' },
	template: `
		<form [formRoot]="form">
			<hlm-field-group>
				<hlm-field>
					<label hlmFieldLabel for="accent">Accent color</label>
					<hlm-color-picker [formField]="form.accent">
						<hlm-color-picker-trigger buttonId="accent" class="w-full" />
						<hlm-color-picker-content *hlmPopoverPortal>
							<hlm-color-area aria-label="Shade" />
							<hlm-color-hue aria-label="Hue" />
							<hlm-color-code />
							<button hlmColorClear>No color</button>
						</hlm-color-picker-content>
					</hlm-color-picker>
					<p hlmFieldDescription>Used for buttons and links.</p>
					<hlm-field-error validator="required">Accent color is required</hlm-field-error>
				</hlm-field>
				<hlm-field orientation="horizontal">
					<button hlmBtn type="submit">Submit</button>
				</hlm-field>
			</hlm-field-group>
		</form>
	`,
})
export class ColorPickerForm {
	private readonly _model = signal<{ accent: string | null }>({ accent: '#0969da' });

	public readonly form = form(
		this._model,
		(schemaPath) => {
			required(schemaPath.accent, { message: 'Accent color is required' });
		},
		{
			submission: {
				action: async () => {
					console.log(this._model());
				},
			},
		},
	);
}
