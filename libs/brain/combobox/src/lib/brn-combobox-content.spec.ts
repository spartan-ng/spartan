import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { BrnComboboxContent } from './brn-combobox-content';
import { BrnComboboxBaseToken } from './brn-combobox.token';

@Component({
	selector: 'brn-combobox-content-host',
	imports: [BrnComboboxContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `<div brnComboboxContent></div>`,
})
class ContentHost {}

const comboboxStub = () => ({
	isExpanded: signal(true),
	visibleItems: signal(true),
	searchInputWrapperWidth: signal<number | undefined>(undefined),
});

describe('BrnComboboxContent', () => {
	it('prevents mousedown from moving DOM focus off the trigger', async () => {
		const view = await render(ContentHost, {
			providers: [{ provide: BrnComboboxBaseToken, useValue: comboboxStub() }],
		});

		const directive = view.fixture.debugElement.query(By.directive(BrnComboboxContent)).injector.get(BrnComboboxContent);
		const event = new MouseEvent('mousedown', { cancelable: true });
		const preventDefault = vi.spyOn(event, 'preventDefault');

		directive['onMouseDown'](event);

		expect(preventDefault).toHaveBeenCalledTimes(1);
	});
});