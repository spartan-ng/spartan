import { ChangeDetectionStrategy, Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { HlmAutocompleteImports } from '../../index';

@Component({
	imports: [HlmAutocompleteImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-autocomplete value="1000">
			<hlm-autocomplete-input showClear [clearAriaLabel]="clearAriaLabel" />
			<hlm-autocomplete-content *hlmAutocompletePortal>
				<div hlmAutocompleteList>
					<hlm-autocomplete-item value="1000">1000</hlm-autocomplete-item>
				</div>
			</hlm-autocomplete-content>
		</hlm-autocomplete>
	`,
})
class HlmAutocompleteClearHost {
	public clearAriaLabel = 'Clear';
}

describe('HlmAutocompleteInput clear button', () => {
	it('has an accessible name', async () => {
		await render(HlmAutocompleteClearHost);

		expect(await screen.findByRole('button', { name: 'Clear' })).toBeTruthy();
	});

	it('uses a custom accessible name', async () => {
		await render(HlmAutocompleteClearHost, { componentProperties: { clearAriaLabel: 'Clear postcode' } });

		expect(await screen.findByRole('button', { name: 'Clear postcode' })).toBeTruthy();
	});
});
