import { userEvent } from '@vitest/browser/context';
import { renderColorPicker } from './brn-color-picker-states';

describe('BrnColorInput', () => {
	const user = userEvent.setup();

	it.each([
		['#abc', '#aabbcc'],
		['  1A7F38 ', '#1a7f38'],
		['#CF222E', '#cf222e'],
	])('should take "%s" with Enter', async (text, expected) => {
		const { host, settle, code } = await renderColorPicker();
		await user.clear(code);
		await user.type(code, text);
		expect(host.changes).toEqual([]);
		await user.keyboard('{Enter}');
		await settle();
		expect(host.value()).toBe(expected);
		expect(host.commits).toEqual([expected]);
		expect(code.value).toBe(expected.toUpperCase());
	});

	it.each(['#12345', 'green', '#1a7f37ff'])('should refuse "%s", mark it and keep it', async (text) => {
		const { host, settle, swatch, code } = await renderColorPicker();
		await user.clear(code);
		await user.type(code, text);
		await user.tab();
		await settle();
		expect(code.value).toBe(text);
		expect(code).toHaveAttribute('aria-invalid', 'true');
		expect(host.changes).toEqual([]);

		await user.click(swatch('red'));
		await settle();
		expect(code.value).toBe('#CF222E');
		expect(code).not.toHaveAttribute('aria-invalid');
	});

	it('should take its error back when the text goes on', async () => {
		const { settle, code } = await renderColorPicker();
		await user.clear(code);
		await user.type(code, 'green{Enter}');
		await settle();
		expect(code).toHaveAttribute('aria-invalid', 'true');
		await user.keyboard('1');
		await settle();
		expect(code.value).toBe('green1');
		expect(code).not.toHaveAttribute('aria-invalid');
	});
});

describe('BrnColorClear', () => {
	it('should take no color, and start from a full one after it', async () => {
		const user = userEvent.setup();
		const { clear, host, settle, hue } = await renderColorPicker('#ff0000');
		await user.click(clear);
		await settle();
		expect(host.value()).toBeNull();
		expect(host.picks).toEqual([null]);
		hue.focus();
		await user.keyboard('{ArrowRight}');
		expect(host.value()).toBe('#ff0400');
	});
});

describe('BrnColorContrast', () => {
	it('should compare the color with the other one of the pair', async () => {
		const { contrast, host, settle } = await renderColorPicker('#777777');
		expect(contrast).toHaveAttribute('data-state', 'sufficient');
		// 4.48:1, just under the limit.
		host.against.set('#ffffff');
		await settle();
		expect(contrast).toHaveAttribute('data-state', 'insufficient');
		host.against.set('#000000');
		await settle();
		expect(contrast).toHaveAttribute('data-state', 'sufficient');
	});
});
