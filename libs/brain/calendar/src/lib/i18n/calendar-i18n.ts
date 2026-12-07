import { inject, Injectable, InjectionToken, type Provider, signal } from '@angular/core';

export type Weekday = 0 | 1 | 2 | 3 | 4 | 5 | 6;

export type MonthLabels = [
	string,
	string,
	string,
	string,
	string,
	string,
	string,
	string,
	string,
	string,
	string,
	string,
];

export interface BrnCalendarI18n {
	formatWeekdayName: (index: number) => string;
	formatHeader: (month: number, year: number) => string;
	formatYear: (year: number) => string;
	formatMonth: (month: number) => string;
	labelPrevious: () => string;
	labelNext: () => string;
	/** The label of the month/year calendar button that goes to the previous year (month view). */
	labelPreviousYear?: () => string;
	/** The label of the month/year calendar button that goes to the next year (month view). */
	labelNextYear?: () => string;
	/** The label of the month/year calendar button that goes to the previous page of years (year view). */
	labelPreviousYears?: () => string;
	/** The label of the month/year calendar button that goes to the next page of years (year view). */
	labelNextYears?: () => string;
	labelWeekday: (index: number) => string;
	months: () => [string, string, string, string, string, string, string, string, string, string, string, string];
	years: (startYear?: number, endYear?: number) => number[];
	firstDayOfWeek: () => Weekday;
}

export const BrnCalendarI18nToken = new InjectionToken<BrnCalendarI18nService>('BrnCalendarI18nToken');

/**
 * Provide the calendar i18n configuration.
 */
export function provideBrnCalendarI18n(configuration?: Partial<BrnCalendarI18n>): Provider {
	return {
		provide: BrnCalendarI18nToken,
		useFactory: () => {
			const service = new BrnCalendarI18nService();
			service.use(configuration ?? defaultCalendarI18n);
			return service;
		},
	};
}

let defaultFormatter: Intl.DateTimeFormat | undefined;

/** The locale the defaults format for: the runtime's default locale (the browser's, in a browser). */
const defaultLocale = (): string => (defaultFormatter ??= new Intl.DateTimeFormat()).resolvedOptions().locale;

/** A date that falls on the given weekday, where 0 is Sunday (2 January 2000 was a Sunday). */
const dateOnWeekday = (weekday: number): Date => new Date(2000, 0, 2 + weekday);

/**
 * The first day of the week for a locale, from the runtime's week data (0 is Sunday).
 * Falls back to Sunday when the runtime has no week data.
 */
const firstDayOfWeekFor = (locale: string): Weekday => {
	try {
		// `getWeekInfo()` is the current API; older runtimes expose a `weekInfo` getter instead.
		const intlLocale = new Intl.Locale(locale) as Intl.Locale & {
			getWeekInfo?: () => { firstDay: number };
			weekInfo?: { firstDay: number };
		};
		const firstDay = intlLocale.getWeekInfo?.().firstDay ?? intlLocale.weekInfo?.firstDay;
		// Week data counts 1 (Monday) to 7 (Sunday); the calendar counts 0 (Sunday) to 6 (Saturday).
		return firstDay ? ((firstDay % 7) as Weekday) : 0;
	} catch {
		return 0;
	}
};

/** Weekday names short enough for a calendar column. */
const weekdayNamesFor = (locale: string): string[] => {
	const dates = [0, 1, 2, 3, 4, 5, 6].map(dateOnWeekday);
	const names = (weekday: 'short' | 'narrow') => {
		const formatter = new Intl.DateTimeFormat(locale, { weekday });
		return dates.map((date) => formatter.format(date).replace(/\.$/, ''));
	};
	const short = names('short');
	// English keeps the two-letter names ("Su", "Mo") the calendar has always shown.
	if (new Intl.Locale(locale).language === 'en') {
		return short.map((name) => name.slice(0, 2));
	}
	// Some locales' short names are whole words (Portuguese "segunda", Arabic "الاثنين"), which would
	// widen the header past the day columns; those locales get the narrow names instead.
	return short.every((name) => name.length <= 3) ? short : names('narrow');
};

interface LocaleDefaults {
	weekdayNames: string[];
	weekdayLabels: string[];
	months: MonthLabels;
	firstDayOfWeek: Weekday;
}

/** The calendar asks for these on every render, so they are worked out once per locale. */
const localeDefaults = new Map<string, LocaleDefaults>();

const defaultsFor = (locale: string): LocaleDefaults => {
	let defaults = localeDefaults.get(locale);
	if (!defaults) {
		const weekdayLabel = new Intl.DateTimeFormat(locale, { weekday: 'long' });
		// The grid is Gregorian, so the month names are too, even where the locale's own calendar is not.
		const monthName = new Intl.DateTimeFormat(locale, { month: 'short', calendar: 'gregory' });
		defaults = {
			weekdayNames: weekdayNamesFor(locale),
			weekdayLabels: [0, 1, 2, 3, 4, 5, 6].map((weekday) => weekdayLabel.format(dateOnWeekday(weekday))),
			months: Array.from({ length: 12 }, (_, month) => monthName.format(new Date(2000, month, 1))) as MonthLabels,
			firstDayOfWeek: firstDayOfWeekFor(locale),
		};
		localeDefaults.set(locale, defaults);
	}
	return defaults;
};

const defaultCalendarI18n: Required<BrnCalendarI18n> = {
	formatWeekdayName: (index: number) => defaultsFor(defaultLocale()).weekdayNames[index],
	// A copy, so a caller that reorders its array cannot change the cached one other calendars use.
	months: () => [...defaultsFor(defaultLocale()).months] as MonthLabels,
	years: (startYear?: number, endYear?: number) => {
		const currentYear = new Date().getFullYear();
		const firstYear = startYear ?? currentYear - 100;
		const lastYear = endYear ?? currentYear + 10;
		return Array.from({ length: lastYear - firstYear + 1 }, (_, i) => firstYear + i);
	},
	formatHeader: (month: number, year: number) => {
		return new Date(year, month).toLocaleDateString(undefined, {
			month: 'long',
			year: 'numeric',
		});
	},
	formatMonth: (month: number) => {
		return new Date(2000, month).toLocaleDateString(undefined, {
			month: 'short',
		});
	},
	formatYear: (year: number): string => {
		return new Date(year, 0).toLocaleDateString(undefined, {
			year: 'numeric',
		});
	},
	labelPrevious: () => 'Go to the previous month',
	labelNext: () => 'Go to the next month',
	labelPreviousYear: () => 'Go to the previous year',
	labelNextYear: () => 'Go to the next year',
	labelPreviousYears: () => 'Go to the previous years',
	labelNextYears: () => 'Go to the next years',
	labelWeekday: (index: number) => defaultsFor(defaultLocale()).weekdayLabels[index],
	firstDayOfWeek: () => defaultsFor(defaultLocale()).firstDayOfWeek,
};

/**
 * Inject the calendar i18n configuration.
 */
export function injectBrnCalendarI18n(): BrnCalendarI18nService {
	return inject(BrnCalendarI18nToken, { optional: true }) ?? inject(BrnCalendarI18nService); // fallback
}

@Injectable({ providedIn: 'root' })
export class BrnCalendarI18nService {
	private readonly _config = signal<BrnCalendarI18n>(defaultCalendarI18n);

	public readonly config = this._config.asReadonly();

	public use(config: Partial<BrnCalendarI18n>) {
		this._config.set({ ...this.config(), ...config });
	}
}
