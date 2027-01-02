import { ChangeDetectionStrategy, Component } from '@angular/core';
import { render } from '@testing-library/angular';
import { HlmNativeSelectImports } from '../index';

@Component({
	selector: 'hlm-form-attributes-host',
	imports: [HlmNativeSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form>
			<hlm-native-select name="country" autocomplete="country" required>
				<option hlmNativeSelectOption value="">Pick a country</option>
				<option hlmNativeSelectOption value="nz">New Zealand</option>
			</hlm-native-select>
		</form>
	`,
})
class FormAttributesHost {}

@Component({
	selector: 'hlm-plain-host',
	imports: [HlmNativeSelectImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-native-select>
			<option hlmNativeSelectOption value="nz">New Zealand</option>
		</hlm-native-select>
	`,
})
class PlainHost {}

describe('HlmNativeSelect form attributes', () => {
	it('sets name, autocomplete and required on the native select', async () => {
		const { container } = await render(FormAttributesHost);
		const select = container.querySelector('select')!;

		expect(select).toHaveAttribute('name', 'country');
		expect(select).toHaveAttribute('autocomplete', 'country');
		expect(select.required).toBe(true);
	});

	it('submits the selected value under its name', async () => {
		const { container } = await render(FormAttributesHost);
		const select = container.querySelector('select')!;
		select.value = 'nz';

		expect(new FormData(container.querySelector('form')!).get('country')).toBe('nz');
	});

	it('leaves the attributes off when they are not set', async () => {
		const { container } = await render(PlainHost);
		const select = container.querySelector('select')!;

		expect(select).not.toHaveAttribute('name');
		expect(select).not.toHaveAttribute('autocomplete');
		expect(select.required).toBe(false);
	});
});
