import { BrnCalendarI18nService } from './calendar-i18n';

/** Makes the runtime's default locale look like `locale` for the defaults under test. */
const useDefaultLocale = (locale: string) => {
	const resolvedOptions = Intl.DateTimeFormat.prototype.resolvedOptions;
	vi.spyOn(Intl.DateTimeFormat.prototype, 'resolvedOptions').mockImplementation(function (this: Intl.DateTimeFormat) {
		return { ...resolvedOptions.call(this), locale };
	});
};

const weekdays = [0, 1, 2, 3, 4, 5, 6];

/** Replaces the runtime's week data on Intl.Locale for the length of `run`, then restores it. */
const withWeekData = (replacements: { getWeekInfo?: unknown; weekInfo?: unknown }, run: () => void) => {
	const proto = Intl.Locale.prototype;
	const saved = Object.keys(replacements).map((key) => [key, Object.getOwnPropertyDescriptor(proto, key)] as const);
	for (const [key, value] of Object.entries(replacements)) {
		Object.defineProperty(proto, key, { value, configurable: true });
	}
	try {
		run();
	} finally {
		for (const [key, descriptor] of saved) {
			if (descriptor) {
				Object.defineProperty(proto, key, descriptor);
			} else {
				Reflect.deleteProperty(proto, key);
			}
		}
	}
};

describe('BrnCalendarI18nService', () => {
	afterEach(() => vi.restoreAllMocks());

	describe('defaultCalendarI18n', () => {
		it('should set years to 100 years in the past and 10 years in the future relative to the current date', () => {
			vi.spyOn(Date.prototype, 'getFullYear').mockReturnValueOnce(2025).mockReturnValueOnce(2026);

			const years = new BrnCalendarI18nService().config().years();

			expect(years).toHaveLength(111);
			expect(years[0]).toBe(1925);
			expect(years.at(-1)).toBe(2035);
		});

		it('should keep the English names and a Sunday start for en-US', () => {
			useDefaultLocale('en-US');
			const config = new BrnCalendarI18nService().config();

			expect(weekdays.map(config.formatWeekdayName)).toEqual(['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']);
			expect(weekdays.map(config.labelWeekday)).toEqual([
				'Sunday',
				'Monday',
				'Tuesday',
				'Wednesday',
				'Thursday',
				'Friday',
				'Saturday',
			]);
			expect(config.months()).toEqual([
				'Jan',
				'Feb',
				'Mar',
				'Apr',
				'May',
				'Jun',
				'Jul',
				'Aug',
				'Sep',
				'Oct',
				'Nov',
				'Dec',
			]);
			expect(config.firstDayOfWeek()).toBe(0);
		});

		it('should follow the locale for weekday names, labels, months and the first day of the week', () => {
			useDefaultLocale('de-DE');
			const config = new BrnCalendarI18nService().config();

			expect(weekdays.map(config.formatWeekdayName)).toEqual(['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']);
			expect(config.labelWeekday(1)).toBe('Montag');
			expect(config.months()[2]).toBe('Mär');
			expect(config.firstDayOfWeek()).toBe(1);
		});

		it('should start the week on Monday for en-GB while keeping two-letter names', () => {
			useDefaultLocale('en-GB');
			const config = new BrnCalendarI18nService().config();

			expect(config.formatWeekdayName(1)).toBe('Mo');
			expect(config.firstDayOfWeek()).toBe(1);
		});

		it('should keep month names Gregorian when the locale defaults to another calendar', () => {
			useDefaultLocale('fa-IR');
			const config = new BrnCalendarI18nService().config();

			// The grid is Gregorian: January must be "ژانویه", not the Persian month "دی".
			expect(config.months()[0]).toBe('ژانویه');
			expect(config.firstDayOfWeek()).toBe(6);
		});

		it('should use narrow weekday names when the short ones are whole words', () => {
			useDefaultLocale('pt-PT');
			const ptConfig = new BrnCalendarI18nService().config();
			expect(weekdays.map(ptConfig.formatWeekdayName).every((name) => name.length === 1)).toBe(true);

			useDefaultLocale('ar-EG');
			const arConfig = new BrnCalendarI18nService().config();
			expect(weekdays.map(arConfig.formatWeekdayName).every((name) => name.length <= 2)).toBe(true);
			expect(arConfig.firstDayOfWeek()).toBe(6);
		});

		it('should give each caller its own copy of the month names', () => {
			useDefaultLocale('es-ES');
			const config = new BrnCalendarI18nService().config();

			const months = config.months();
			months.reverse();

			expect(config.months()).not.toBe(months);
			expect(config.months()[0]).toBe('ene');
		});

		it('should read the older weekInfo getter when getWeekInfo is missing', () => {
			useDefaultLocale('it-IT');

			withWeekData({ getWeekInfo: undefined, weekInfo: { firstDay: 1 } }, () => {
				expect(new BrnCalendarI18nService().config().firstDayOfWeek()).toBe(1);
			});
		});

		it('should fall back to a Sunday start when the runtime has no week data', () => {
			useDefaultLocale('nl-NL');

			withWeekData({ getWeekInfo: undefined, weekInfo: undefined }, () => {
				expect(new BrnCalendarI18nService().config().firstDayOfWeek()).toBe(0);
			});
		});
	});
});
