import { ChangeDetectionStrategy, Component, input, viewChild } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render, type RenderResult } from '@testing-library/angular';
import { HlmDatePickerImports } from '../../index';
import { HlmDatePicker } from '../hlm-date-picker';
import { HlmMonthYearPicker } from '../hlm-month-year-picker';

const flush = async () => {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => setTimeout(resolve, 0));
};

@Component({
	selector: 'hlm-date-picker-allow-deselect-host',
	imports: [HlmDatePickerImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-date-picker [formControl]="control" [allowDeselect]="allowDeselect()" [autoCloseOnSelect]="true">
			<hlm-date-picker-trigger buttonId="date">Pick a date</hlm-date-picker-trigger>
		</hlm-date-picker>
	`,
})
class DatePickerHost {
	public readonly allowDeselect = input(true);
	public readonly control = new FormControl<Date | null>(new Date(2026, 8, 18));
	public readonly datePicker = viewChild.required(HlmDatePicker);
}

@Component({
	selector: 'hlm-month-year-picker-allow-deselect-host',
	imports: [HlmDatePickerImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-month-year-picker [formControl]="control" [allowDeselect]="allowDeselect()" [autoCloseOnSelect]="true">
			<hlm-date-picker-trigger buttonId="month">Pick a month</hlm-date-picker-trigger>
		</hlm-month-year-picker>
	`,
})
class MonthYearPickerHost {
	public readonly allowDeselect = input(true);
	public readonly control = new FormControl<Date | null>(new Date(2026, 8, 1));
	public readonly picker = viewChild.required(HlmMonthYearPicker);
}

const overlayPane = (): HTMLElement | null => document.querySelector('.cdk-overlay-pane');

const selectedButton = (): HTMLButtonElement => {
	const button = overlayPane()?.querySelector<HTMLButtonElement>('button[aria-selected="true"]');
	expect(button).toBeTruthy();
	return button as HTMLButtonElement;
};

const settle = async (view: RenderResult<unknown>) => {
	view.detectChanges();
	await flush();
	view.detectChanges();
};

describe('HlmDatePicker allowDeselect', () => {
	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	const pickSelectedDay = async (view: RenderResult<DatePickerHost>) => {
		view.fixture.componentInstance.datePicker().open();
		await settle(view);
		selectedButton().click();
		await settle(view);
	};

	it('clears the value when the selected day is picked again by default', async () => {
		const view = await render(DatePickerHost);

		await pickSelectedDay(view);

		expect(view.fixture.componentInstance.control.value).toBeNull();
	});

	it('keeps the day selected and closes when it is picked again and allowDeselect is false', async () => {
		const view = await render(DatePickerHost, { inputs: { allowDeselect: false } });
		const { control } = view.fixture.componentInstance;

		await pickSelectedDay(view);

		expect(control.value).toEqual(new Date(2026, 8, 18));
		expect(overlayPane()?.querySelector('hlm-calendar')).toBeFalsy();

		// a second time, after the value came from this calendar's own pick
		await pickSelectedDay(view);

		expect(control.value).toEqual(new Date(2026, 8, 18));
		expect(overlayPane()?.querySelector('hlm-calendar')).toBeFalsy();
	});
});

describe('HlmMonthYearPicker allowDeselect', () => {
	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	const pickSelectedMonth = async (view: RenderResult<MonthYearPickerHost>) => {
		view.fixture.componentInstance.picker().open();
		await settle(view);
		// the calendar opens on the year view: the selected year leads to the month view
		selectedButton().click();
		await settle(view);
		selectedButton().click();
		await settle(view);
	};

	it('clears the value when the selected month is picked again by default', async () => {
		const view = await render(MonthYearPickerHost);

		await pickSelectedMonth(view);

		expect(view.fixture.componentInstance.control.value).toBeNull();
	});

	it('keeps the month selected and closes when it is picked again and allowDeselect is false', async () => {
		const view = await render(MonthYearPickerHost, { inputs: { allowDeselect: false } });
		const { control } = view.fixture.componentInstance;

		await pickSelectedMonth(view);

		expect(control.value).toEqual(new Date(2026, 8, 1));
		expect(overlayPane()?.querySelector('hlm-month-year-calendar')).toBeFalsy();
	});
});
