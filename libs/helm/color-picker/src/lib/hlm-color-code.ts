import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgControl } from '@angular/forms';
import { BrnColorInput } from '@spartan-ng/brain/color-picker';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInput } from '@spartan-ng/helm/input';

/** The code of the color with its label. The error has its place kept, so nothing below it moves. */
@Component({
	selector: 'hlm-color-code',
	exportAs: 'hlmColorCode',
	imports: [BrnColorInput, HlmFieldImports, HlmInput],
	// The input would take the control of the picker around it, and its errors, for its own.
	providers: [{ provide: NgControl, useValue: null }],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { class: 'block', 'data-slot': 'color-code' },
	template: `
		<div hlmField class="gap-1">
			<div class="flex items-center gap-3">
				<!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -- the field gives the label its control -->
				<label hlmFieldLabel class="shrink-0">{{ label() }}</label>
				<input
					hlmInput
					brnColorInput
					#code="brnColorInput"
					[forceInvalid]="code.invalid()"
					[aria-describedby]="code.invalid() ? _errorId : null"
				/>
			</div>
			<div class="min-h-4">
				@if (code.invalid()) {
					<hlm-field-error forceShow class="block text-xs leading-4" [id]="_errorId">{{ errorText() }}</hlm-field-error>
				}
			</div>
		</div>
	`,
})
export class HlmColorCode {
	private static _nextId = 0;

	/** The label of the input. */
	public readonly label = input<string>('Code');

	/** What is said about a text that is no color. */
	public readonly errorText = input<string>('Enter a code, e.g. #1A7F37.');

	protected readonly _errorId = `hlm-color-code-error-${++HlmColorCode._nextId}`;
}
