import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { fireEvent, render } from '@testing-library/angular';
import { BrnCalendar } from './brn-calendar';
import { BrnCalendarCellButton } from './brn-calendar-cell-button';
import { BrnMonthYearCalendar } from './month-year-calendar/brn-month-year-calendar';
import { BrnMonthYearCalendarMonthButton } from './month-year-calendar/brn-month-year-calendar-month-button';

@Component({
	imports: [BrnCalendar, BrnCalendarCellButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnCalendar #calendar="brnCalendar" [(date)]="date" [allowDeselect]="allowDeselect()">
			@for (day of calendar.days(); track day.getTime()) {
				<button brnCalendarCellButton [date]="day">{{ day.getDate() }}</button>
			}
		</div>
	`,
})
class CalendarHost {
	public readonly date = signal<Date | undefined>(new Date(2026, 8, 18));
	public readonly allowDeselect = signal(true);
}

@Component({
	imports: [BrnMonthYearCalendar, BrnMonthYearCalendarMonthButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnMonthYearCalendar
			#picker="brnMonthYearCalendar"
			view="month"
			[(date)]="date"
			[allowDeselect]="allowDeselect()"
		>
			@for (month of picker.months(); track $index) {
				<button brnMonthYearCalendarMonthButton [date]="month">month-{{ $index }}</button>
			}
		</div>
	`,
})
class MonthYearCalendarHost {
	public readonly date = signal<Date | undefined>(new Date(2026, 8, 1));
	public readonly allowDeselect = signal(true);
}

function buttonWithText(container: HTMLElement, text: string): HTMLButtonElement {
	const button = [...container.querySelectorAll<HTMLButtonElement>('button')].find(
		(el) => el.textContent?.trim() === text,
	);
	if (!button) throw new Error(`Missing button ${text}`);
	return button;
}

describe('BrnCalendar allowDeselect', () => {
	it('clears the date when the selected day is picked again by default', async () => {
		const { container, fixture } = await render(CalendarHost);

		fireEvent.click(buttonWithText(container, '18'));
		fixture.detectChanges();

		expect(fixture.componentInstance.date()).toBeUndefined();
	});

	it('keeps the date when the selected day is picked again and allowDeselect is false', async () => {
		const { container, fixture } = await render(CalendarHost);
		fixture.componentInstance.allowDeselect.set(false);
		fixture.detectChanges();

		fireEvent.click(buttonWithText(container, '18'));
		fixture.detectChanges();

		expect(fixture.componentInstance.date()).toEqual(new Date(2026, 8, 18));
	});
});

describe('BrnMonthYearCalendar allowDeselect', () => {
	it('clears the date when the selected month is picked again by default', async () => {
		const { container, fixture } = await render(MonthYearCalendarHost);

		fireEvent.click(buttonWithText(container, 'month-8'));
		fixture.detectChanges();

		expect(fixture.componentInstance.date()).toBeUndefined();
	});

	it('keeps the date when the selected month is picked again and allowDeselect is false', async () => {
		const { container, fixture } = await render(MonthYearCalendarHost);
		fixture.componentInstance.allowDeselect.set(false);
		fixture.detectChanges();

		fireEvent.click(buttonWithText(container, 'month-8'));
		fixture.detectChanges();

		expect(fixture.componentInstance.date()).toEqual(new Date(2026, 8, 1));
	});
});
