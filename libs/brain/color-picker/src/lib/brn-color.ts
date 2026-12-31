import { colord, extend } from 'colord';
import a11yPlugin from 'colord/plugins/a11y';

// The only file that knows the color library: another one replaces it here.
extend([a11yPlugin]);

/** The value of a color picker: a lower-case `#rrggbb` code, or `null` for no color. */
export type BrnColorValue = string | null;

/**
 * A color as its handles stand: the hue from 0 to 360, the saturation and the brightness from 0 to
 * 100. Not rounded, and with a hue also for black, white and the grays, whose code has none.
 */
export interface BrnColorChannels {
	hue: number;
	saturation: number;
	brightness: number;
}

export type BrnColorFamily =
	| 'black'
	| 'gray'
	| 'white'
	| 'red'
	| 'orange'
	| 'brown'
	| 'yellow'
	| 'lime'
	| 'green'
	| 'turquoise'
	| 'blue'
	| 'violet'
	| 'magenta'
	| 'pink';

export type BrnColorTone = 'dark' | 'medium' | 'light';

/** What a color looks like, for a name in words. */
export interface BrnColorDescription {
	family: BrnColorFamily;
	tone: BrnColorTone;
}

const HEX = /^#?([\da-f]{3}|[\da-f]{6})$/i;

/**
 * Reads a color code: `#1a7f37`, `1A7F37` and the short `#abc`, with spaces around it.
 * Anything else — also a code with transparency — is `null`.
 */
export function parseBrnColor(text: string | null | undefined): BrnColorValue {
	const code = HEX.exec(text?.trim() ?? '')?.[1];
	return code ? colord(`#${code}`).toHex() : null;
}

/** The value as a picker keeps it; `undefined` for a code that is no color. */
export function normalizeBrnColor(value: BrnColorValue | undefined): BrnColorValue | undefined {
	return value === null ? null : (parseBrnColor(value) ?? undefined);
}

export function brnColorFromChannels({ hue, saturation, brightness }: BrnColorChannels): string {
	return colord({ h: hue, s: saturation, v: brightness }).toHex();
}

/** Not the library's `toHsv`: it rounds each channel, and a move of one would change the others. */
export function brnColorToChannels(color: string): BrnColorChannels {
	const { r, g, b } = colord(color).toRgb();
	const max = Math.max(r, g, b);
	const chroma = max - Math.min(r, g, b);
	let sector = 0;
	if (chroma > 0) {
		if (max === r) sector = ((g - b) / chroma + 6) % 6;
		else if (max === g) sector = (b - r) / chroma + 2;
		else sector = (r - g) / chroma + 4;
	}
	return {
		hue: sector * 60,
		saturation: max === 0 ? 0 : (chroma / max) * 100,
		brightness: (max / 255) * 100,
	};
}

/** The WCAG contrast ratio of two colors, from 1 to 21. */
export function brnColorContrast(color: string, other: string): number {
	return colord(color).contrast(other);
}

/** Black or white, whichever is easier to see on the color. */
export function brnColorForeground(color: string): '#000000' | '#ffffff' {
	return brnColorContrast(color, '#000000') >= brnColorContrast(color, '#ffffff') ? '#000000' : '#ffffff';
}

/** The upper end of each family's hues, in degrees. */
const FAMILIES: readonly (readonly [number, BrnColorFamily])[] = [
	[15, 'red'],
	[45, 'orange'],
	[70, 'yellow'],
	[90, 'lime'],
	[160, 'green'],
	[195, 'turquoise'],
	[255, 'blue'],
	[290, 'violet'],
	[325, 'magenta'],
	[345, 'pink'],
	[360, 'red'],
];

/** The distance of a color's channels, in percent, under which it is seen as a gray. */
const GRAY_CHROMA = 8;

export function describeBrnColor(color: string): BrnColorDescription {
	const { hue, saturation, brightness } = brnColorToChannels(color);
	const lightness = colord(color).toHsl().l;
	const tone = lightness < 35 ? 'dark' : lightness < 70 ? 'medium' : 'light';

	if ((saturation * brightness) / 100 < GRAY_CHROMA) {
		if (lightness <= 5) return { family: 'black', tone: 'medium' };
		if (lightness >= 98) return { family: 'white', tone: 'medium' };
		return { family: 'gray', tone };
	}

	const family = FAMILIES.find(([end]) => hue < end)?.[1] ?? 'red';
	// Two colors with a name of their own: a dark orange is a brown, a light red a pink.
	if (family === 'orange' && lightness < 40) {
		return { family: 'brown', tone: lightness < 20 ? 'dark' : 'medium' };
	}
	if (family === 'red' && lightness >= 70) return { family: 'pink', tone };
	return { family, tone };
}

/** The English name of a color, e.g. `dark green`. */
export function brnColorName({ family, tone }: BrnColorDescription): string {
	return tone === 'medium' ? family : `${tone} ${family}`;
}
