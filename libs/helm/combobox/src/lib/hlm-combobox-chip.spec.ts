import { ChangeDetectionStrategy, Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { HlmComboboxImports } from '../index';

@Component({
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-combobox-multiple [value]="['Angular']">
			<hlm-combobox-chips>
				<ng-template hlmComboboxValues let-values>
					@for (value of values; track $index) {
						<hlm-combobox-chip [value]="value" [removeAriaLabel]="'Remove ' + value">{{ value }}</hlm-combobox-chip>
					}
				</ng-template>
				<input hlmComboboxChipInput aria-label="Frameworks" />
			</hlm-combobox-chips>
			<hlm-combobox-content *hlmComboboxPortal>
				<div hlmComboboxList>
					<hlm-combobox-item value="Angular">Angular</hlm-combobox-item>
				</div>
			</hlm-combobox-content>
		</hlm-combobox-multiple>
	`,
})
class HlmComboboxChipHost {}

describe('HlmComboboxChip remove button', () => {
	it('has an accessible name', async () => {
		await render(HlmComboboxChipHost);

		expect(await screen.findByRole('button', { name: 'Remove Angular' })).toBeTruthy();
	});
});
