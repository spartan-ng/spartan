import {
	brnColorContrast,
	brnColorForeground,
	brnColorFromChannels,
	brnColorName,
	brnColorToChannels,
	describeBrnColor,
	parseBrnColor,
} from '../../index';

describe('color conversion', () => {
	it.each([
		['#1A7F37', '#1a7f37'],
		['1a7f37', '#1a7f37'],
		[' #abc ', '#aabbcc'],
		['#abcd', null],
		['#aabbccdd', null],
		['##aabbcc', null],
		['rgb(1, 2, 3)', null],
		['', null],
		[null, null],
	])('should read "%s" as %s', (text, expected) => {
		expect(parseBrnColor(text)).toBe(expected);
	});

	it('should convert a color to its channels and back', () => {
		expect(brnColorToChannels('#ff0000')).toEqual({ hue: 0, saturation: 100, brightness: 100 });
		expect(brnColorFromChannels({ hue: 120, saturation: 100, brightness: 100 })).toBe('#00ff00');
	});

	it('should give every color back from its channels', () => {
		const levels = [0, 1, 2, 26, 55, 127, 128, 137, 200, 253, 254, 255];
		for (const red of levels) {
			for (const green of levels) {
				for (const blue of levels) {
					const color = `#${[red, green, blue].map((level) => level.toString(16).padStart(2, '0')).join('')}`;
					expect(brnColorFromChannels(brnColorToChannels(color))).toBe(color);
				}
			}
		}
	});

	it.each([
		['#ff0000', 0],
		['#ffff00', 60],
		['#00ff00', 120],
		['#00ffff', 180],
		['#0000ff', 240],
		['#ff00ff', 300],
		['#fefeff', 240],
		['#010000', 0],
	])('should give %s the hue %d', (color, degrees) => {
		expect(brnColorToChannels(color).hue).toBe(degrees);
	});

	it.each([
		['#000000', 'black'],
		['#ffffff', 'white'],
		['#808080', 'gray'],
		['#333333', 'dark gray'],
		['#6e7781', 'gray'],
		['#dddddd', 'light gray'],
		['#ff0000', 'red'],
		['#800000', 'dark red'],
		['#ffc0cb', 'light pink'],
		['#ffa500', 'orange'],
		['#8b4513', 'brown'],
		['#ffff00', 'yellow'],
		['#1a7f37', 'dark green'],
		['#40e0d0', 'turquoise'],
		['#0969da', 'blue'],
		['#8250df', 'violet'],
		['#ff00ff', 'magenta'],
	])('should call %s %s', (color, name) => {
		expect(brnColorName(describeBrnColor(color))).toBe(name);
	});

	it('should give a readable foreground for every gray', () => {
		expect(brnColorContrast('#ffffff', '#000000')).toBe(21);
		for (let step = 0; step <= 255; step++) {
			const gray = `#${step.toString(16).padStart(2, '0').repeat(3)}`;
			expect(brnColorContrast(gray, brnColorForeground(gray))).toBeGreaterThan(4.5);
		}
	});
});
