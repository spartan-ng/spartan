import userEvent from '@testing-library/user-event';
import type { BrnColorValue } from '../brn-color';
import { renderColorPicker } from './brn-color-picker-states';

describe('BrnColorSwatches', () => {
	const user = userEvent.setup();
	const checked = (container: Element) =>
		Array.from(container.querySelectorAll('[role="radio"][aria-checked="true"]'), (each) =>
			each.getAttribute('aria-label'),
		);
	const stops = (container: Element) =>
		Array.from(container.querySelectorAll('[role="radio"][tabindex="0"]'), (each) => each.getAttribute('aria-label'));

	it('should be one tab stop, on the chosen swatch or on the first', async () => {
		const { container, host, settle } = await renderColorPicker();
		expect(checked(container)).toEqual(['forest, #1A7F37']);
		expect(stops(container)).toEqual(['forest, #1A7F37']);

		host.value.set('#123456');
		await settle();
		expect(checked(container)).toEqual([]);
		expect(stops(container)).toEqual(['Automatic']);

		host.value.set(null);
		await settle();
		expect(checked(container)).toEqual(['Automatic']);
	});

	it('should choose with the arrows, over a disabled swatch and round', async () => {
		const { host, settle, swatch } = await renderColorPicker('#0969da');
		swatch('blue').focus();
		await user.keyboard('{ArrowRight}');
		await settle();
		expect(host.value()).toBe('#cf222e');
		expect(document.activeElement).toBe(swatch('red'));

		await user.keyboard('{End}{ArrowRight}');
		expect(host.value()).toBeNull();
		await user.keyboard('{ArrowLeft}');
		expect(host.value()).toBe('#8250df');
		await user.keyboard('{Home}');
		expect(host.value()).toBeNull();
		expect(host.picks).toEqual([]);
	});

	it('should go up and down by the rows on the screen', async () => {
		const { host, swatch } = await renderColorPicker('#ffffff');
		swatch('white').focus();
		await user.keyboard('{ArrowDown}');
		expect(host.value()).toBe('#cf222e');
		await user.keyboard('{ArrowDown}');
		expect(host.value()).toBe('#cf222e');
		await user.keyboard('{ArrowUp}');
		expect(host.value()).toBe('#ffffff');
		await user.keyboard('{ArrowUp}');
		expect(host.value()).toBeNull();
		// Under the first one is the disabled swatch: the nearest enabled one is taken.
		await user.keyboard('{ArrowDown}{ArrowDown}');
		expect(host.value()).toBe('#cf222e');
	});

	it.each(['start', 'center', 'end'])(
		'should tell the rows apart with swatches of other heights, at the %s',
		async (align) => {
			const { host, swatch } = await renderColorPicker('#ffffff');
			(swatch('white').parentElement as HTMLElement).style.alignItems = align;
			// The rows: forest, white, black, blue / broken, red, gold, violet.
			swatch('black').style.height = '60px';
			swatch('gold').style.height = '60px';
			swatch('white').focus();
			await user.keyboard('{ArrowDown}');
			expect(host.value()).toBe('#cf222e');
			await user.keyboard('{ArrowUp}');
			expect(host.value()).toBe('#ffffff');
			await user.keyboard('{ArrowRight}{ArrowDown}');
			expect(host.value()).toBe('#bf8700');
			await user.keyboard('{ArrowUp}');
			expect(host.value()).toBe('#000000');
		},
	);

	it('should emit picked for a click, also on the chosen swatch', async () => {
		const { host, settle, swatch } = await renderColorPicker();
		await user.click(swatch('forest'));
		await user.click(swatch('red'));
		await settle();
		expect(host.picks).toEqual(['#1a7f37', '#cf222e']);
		expect(host.changes).toEqual(['#cf222e']);
		expect(host.commits).toEqual(['#cf222e']);
	});

	it('should disable a swatch whose code is no color, and all of them with the picker', async () => {
		const { container, host, settle } = await renderColorPicker();
		const disabled = () => container.querySelectorAll('[role="radio"]:disabled').length;
		expect(disabled()).toBe(1);
		host.disabled.set(true);
		await settle();
		expect(disabled()).toBe(9);
	});

	it('should have no checked swatch for several colors, until one is taken', async () => {
		const { container, host, settle, swatch } = await renderColorPicker(null);
		const picked: BrnColorValue[] = [];
		host.picker().picked.subscribe((color) => picked.push(color));
		host.mixed.set(true);
		await settle();
		expect(checked(container)).toEqual([]);

		swatch('Automatic').focus();
		await user.keyboard('{ArrowDown}');
		await settle();
		expect(checked(container)).toEqual(['forest, #1A7F37']);
		expect(picked).toEqual([]);

		// The color the picker has already is one to take too.
		host.picker().select(null);
		host.mixed.set(false);
		await settle();
		host.mixed.set(true);
		await settle();
		expect(checked(container)).toEqual([]);
		await user.click(swatch('Automatic'));
		await settle();
		expect(picked).toEqual([null]);
		expect(checked(container)).toEqual(['Automatic']);
	});
});
