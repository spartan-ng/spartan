import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { BrnComboboxContent } from './brn-combobox-content';
import { BrnComboboxBaseToken } from './brn-combobox.token';

@Component({
	selector: 'brn-combobox-content-host',
	imports: [BrnComboboxContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnComboboxContent></div>
	`,
})
class ContentHost {}

@Component({
	selector: 'brn-combobox-content-with-input-host',
	imports: [BrnComboboxContent],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnComboboxContent><input type="search" /></div>
	`,
})
class ContentWithInputHost {}

const comboboxStub = () => ({
	isExpanded: signal(true),
	visibleItems: signal(true),
	searchInputWrapperWidth: signal<number | undefined>(undefined),
});

describe('BrnComboboxContent', () => {
	it('prevents mousedown on content from moving DOM focus off the trigger', async () => {
		const view = await render(ContentHost, {
			providers: [{ provide: BrnComboboxBaseToken, useValue: comboboxStub() }],
		});

		const contentEl = view.fixture.debugElement.query(By.directive(BrnComboboxContent)).nativeElement;
		const event = new MouseEvent('mousedown', { cancelable: true, bubbles: true });

		contentEl.dispatchEvent(event);

		expect(event.defaultPrevented).toBe(true);
	});

	it('allows mousedown on search inputs inside content', async () => {
		const view = await render(ContentWithInputHost, {
			providers: [{ provide: BrnComboboxBaseToken, useValue: comboboxStub() }],
		});

		const inputEl = view.fixture.debugElement.query(By.css('input')).nativeElement;
		const event = new MouseEvent('mousedown', { cancelable: true, bubbles: true });

		inputEl.dispatchEvent(event);

		expect(event.defaultPrevented).toBe(false);
	});
});
