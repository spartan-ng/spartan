import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import userEvent from '@testing-library/user-event';
import { cdp, userEvent as pointer } from '@vitest/browser/context';
import { BrnColorPicker, BrnColorPickerImports, brnColorToChannels, type BrnColorValue } from '../../index';
import { renderColorPicker } from './brn-color-picker-states';

type Point = [x: number, y: number];

/**
 * Real touches of the browser, which captures each of them by itself. For `touchEnd` the fingers are the
 * lifted ones, or else all that are down; the points are in the elements.
 */
async function touch(
	type: 'touchStart' | 'touchMove' | 'touchEnd',
	fingers: Record<number, [HTMLElement, Point]> = {},
) {
	const frame = window.frameElement;
	const page = frame?.getBoundingClientRect();
	const scale = page ? page.width / window.innerWidth : 1;
	const touchPoints = Object.entries(fingers).map(([id, [element, [x, y]]]) => {
		const { left, top } = element.getBoundingClientRect();
		return { id: Number(id), x: (page?.left ?? 0) + (left + x) * scale, y: (page?.top ?? 0) + (top + y) * scale };
	});
	const session = cdp() as unknown as { send(method: string, params: object): Promise<void> };
	await session.send('Input.dispatchTouchEvent', { type, touchPoints });
	// The browser hands out the moves with the next frame.
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
}

@Component({
	imports: [BrnColorPickerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		@if (isShown()) {
			<div brnColorPicker value="#1a7f37" (valueCommit)="commits.push($event)">
				<div brnColorArea aria-label="Shade" style="width: 200px; height: 100px; touch-action: none">
					<input brnColorAreaInput="saturation" aria-label="Saturation" />
				</div>
			</div>
		}
	`,
})
class ColorPickerTakenAway {
	public readonly picker = viewChild(BrnColorPicker);
	public readonly isShown = signal(true);
	public readonly commits: BrnColorValue[] = [];
}

describe('BrnColorArea', () => {
	const user = userEvent.setup();

	it('should take the color under the pointer and commit it once the drag ends', async () => {
		const { host, settle, area, saturation, brightness } = await renderColorPicker();
		await pointer.dragAndDrop(area, area, {
			sourcePosition: { x: 20, y: 10 },
			targetPosition: { x: 100, y: 50 },
		});
		await settle();
		expect(Number(saturation.value)).toBeCloseTo(50, -1);
		expect(Number(brightness.value)).toBeCloseTo(50, -1);
		expect(brnColorToChannels(host.value() ?? '').hue).toBeGreaterThan(130);
		expect(host.changes.length).toBeGreaterThan(1);
		expect(host.commits).toEqual([host.value()]);
		expect(document.activeElement).toBe(saturation);
	});

	it('should move by 1, by 10 with Shift, and to the edges of the axis in use', async () => {
		const { settle, saturation, brightness } = await renderColorPicker();
		const at = async () => {
			await settle();
			return [saturation.value, brightness.value];
		};
		saturation.focus();
		expect(await at()).toEqual(['80', '50']);
		await user.keyboard('{ArrowRight}');
		expect(await at()).toEqual(['81', '50']);
		await user.keyboard('{Shift>}{ArrowLeft}{/Shift}');
		expect(await at()).toEqual(['71', '50']);
		await user.keyboard('{ArrowUp}');
		expect(await at()).toEqual(['71', '51']);
		expect(document.activeElement).toBe(brightness);
		await user.keyboard('{Shift>}{ArrowDown}{/Shift}{PageDown}');
		expect(await at()).toEqual(['71', '31']);
		await user.keyboard('{End}{ArrowRight}{Home}');
		expect(await at()).toEqual(['0', '100']);
	});

	it('should stop at the edge, so one key back leaves it', async () => {
		const { settle, saturation, brightness } = await renderColorPicker();
		saturation.focus();
		await pointer.keyboard('{Shift>}{ArrowRight>4/}{ArrowUp>7/}{/Shift}{ArrowLeft}{ArrowDown}');
		await settle();
		expect([saturation.value, brightness.value]).toEqual(['99', '99']);
		await pointer.keyboard('{Shift>}{ArrowLeft>12/}{ArrowDown>12/}{/Shift}{ArrowRight}{ArrowUp}');
		await settle();
		expect([saturation.value, brightness.value]).toEqual(['1', '1']);
	});

	it('should keep the hue and the saturation through black, white and gray', async () => {
		const { host, settle, swatch, saturation, hue } = await renderColorPicker();
		saturation.focus();
		await user.keyboard('{ArrowUp}{Home}');
		await settle();
		expect(host.value()).toBe('#000000');
		expect(hue).toHaveAttribute('aria-valuenow', '137');
		expect(saturation.value).toBe('80');
		await user.keyboard('{End}');
		const channels = brnColorToChannels(host.value() ?? '');
		expect(channels.hue).toBeCloseTo(137, 0);
		expect(channels.saturation).toBeCloseTo(80, 0);

		await user.click(swatch('white'));
		await settle();
		expect(hue).toHaveAttribute('aria-valuenow', '137');
	});

	it('should be one tab stop that a screen reader reads with the color', async () => {
		const { settle, area, saturation, brightness } = await renderColorPicker();
		expect([saturation.tabIndex, brightness.tabIndex]).toEqual([0, -1]);
		expect(saturation).toHaveAttribute('aria-valuetext', 'Saturation: 80%, Brightness: 50%, forest, #1A7F37');
		saturation.focus();
		await user.keyboard('{ArrowDown}');
		await settle();
		expect([saturation.tabIndex, brightness.tabIndex]).toEqual([-1, 0]);
		expect(brightness).toHaveAttribute('aria-valuetext', '49%, dark green');
		brightness.blur();
		await settle();
		expect(brightness.getAttribute('aria-valuetext')).toMatch(/^Saturation: 80%, Brightness: 49%, dark green, #/);

		brightness.focus();
		await user.keyboard('{ArrowDown}');
		await settle();
		expect(brightness).toHaveAttribute('aria-valuetext', '48%, dark green');
		await pointer.click(area);
		await settle();
		expect(brightness.getAttribute('aria-valuetext')).toMatch(/^Saturation: 50%, Brightness: 50%, /);
	});

	it('should give the color back when a key goes there and back', async () => {
		const { host, saturation } = await renderColorPicker();
		saturation.focus();
		await user.keyboard('{ArrowRight}');
		expect(host.value()).not.toBe('#1a7f37');
		await user.keyboard('{ArrowLeft}{ArrowUp}{ArrowDown}');
		expect(host.value()).toBe('#1a7f37');
	});

	it.each(['ctrlKey', 'altKey', 'metaKey'])('should leave a key with %s to the browser', async (modifier) => {
		const { host, saturation } = await renderColorPicker();
		const event = new KeyboardEvent('keydown', {
			key: 'ArrowRight',
			[modifier]: true,
			bubbles: true,
			cancelable: true,
		});
		saturation.dispatchEvent(event);
		expect(event.defaultPrevented).toBe(false);
		expect(host.changes).toEqual([]);
	});
});

describe('BrnColorHue', () => {
	const user = userEvent.setup();

	it('should move with the keyboard and name the hue', async () => {
		const { host, settle, hue } = await renderColorPicker();
		expect(hue).toHaveAttribute('aria-valuetext', '137°, green');
		hue.focus();
		await user.keyboard('{Shift>}{ArrowRight}{/Shift}');
		await settle();
		expect(hue).toHaveAttribute('aria-valuenow', '147');
		expect(host.commits).toEqual([host.value()]);
	});

	it('should keep the saturation and the brightness when the hue goes there and back', async () => {
		const { host, hue } = await renderColorPicker('#0969da');
		const { saturation, brightness } = brnColorToChannels('#0969da');
		hue.focus();
		for (const key of ['{ArrowRight}', '{ArrowLeft}']) {
			const before = host.value();
			await user.keyboard(key);
			expect(host.value()).not.toBe(before);
			expect(brnColorToChannels(host.value() ?? '')).toMatchObject({ saturation, brightness });
		}
	});

	it('should be disabled alone', async () => {
		const { host, settle, hue, track } = await renderColorPicker();
		host.hueDisabled.set(true);
		await settle();
		expect(hue).toHaveAttribute('data-disabled');
		await pointer.click(track, { position: { x: 100, y: 10 } });
		hue.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
		expect(host.changes).toEqual([]);
		expect(document.activeElement).not.toBe(hue);

		// The picker is not disabled, and the click has started no drag.
		host.picker().select('#0969da');
		expect(host.commits).toEqual(['#0969da']);
		host.hueDisabled.set(false);
		await settle();
		await pointer.click(track, { position: { x: 100, y: 10 } });
		await settle();
		expect(hue).toHaveAttribute('aria-valuenow', '180');
	});

	it('should change nothing of a gray', async () => {
		const { host, settle, hue } = await renderColorPicker('#777777');
		hue.focus();
		await user.keyboard('{ArrowRight}{End}');
		await settle();
		expect(hue).toHaveAttribute('aria-valuenow', '360');
		expect(host.changes).toEqual([]);
	});

	it('should commit once a drag ends', async () => {
		const { host, settle, hue, track } = await renderColorPicker();
		await pointer.dragAndDrop(track, track, {
			sourcePosition: { x: 20, y: 10 },
			targetPosition: { x: 100, y: 10 },
		});
		await settle();
		expect(Number(hue.getAttribute('aria-valuenow'))).toBeCloseTo(180, -1);
		expect(host.commits).toEqual([host.value()]);
	});
});

describe('The pointer of a color picker', () => {
	const parts = ['area', 'track', 'thumb'] as const;

	async function renderPart(name: (typeof parts)[number]) {
		const picker = await renderColorPicker();
		const { area, hue, track } = picker;
		return { ...picker, part: { area, track, thumb: hue }[name] };
	}

	it.each(parts)('should move nothing with another button on the %s', async (name) => {
		const { host, hue, part } = await renderPart(name);
		await pointer.click(part, { button: 'right', position: { x: 5, y: 5 } });
		await pointer.click(part, { button: 'middle', position: { x: 5, y: 5 } });
		expect(host.changes).toEqual([]);

		// Nor does it start a drag: the next change is complete at once.
		hue.focus();
		await pointer.keyboard('{ArrowRight}');
		expect(host.changes).toEqual([host.value()]);
		expect(host.commits).toEqual([host.value()]);
	});

	it('should take nothing while the picker is disabled', async () => {
		const { host, settle, hue } = await renderColorPicker();
		host.disabled.set(true);
		await settle();
		expect(hue).toHaveAttribute('data-disabled');
		await pointer.click(hue, { force: true });
		host.picker().select('#0969da');
		host.picker().setChannels({ hue: 200 });
		expect(host.changes).toEqual([]);
	});

	it('should commit nothing when the handle is let go where it was', async () => {
		const { host, hue } = await renderColorPicker();
		await pointer.click(hue);
		expect(document.activeElement).toBe(hue);
		expect(host.commits).toEqual([]);
	});

	it.each(['area', 'track'] as const)('should take a code still typed before it moves on the %s', async (name) => {
		const { host, settle, code, part } = await renderPart(name);
		await pointer.fill(code, '#abcdef');
		await pointer.click(part, { position: { x: 20, y: 10 } });
		await settle();
		expect(host.value()).not.toBe('#abcdef');
		expect(host.changes).toEqual(['#abcdef', host.value()]);
		expect(host.commits).toEqual(['#abcdef', host.value()]);
		expect(code.value).toBe(host.value()?.toUpperCase());
	});

	it.each(['area', 'track'] as const)('should leave no error of a text when it moves on the %s', async (name) => {
		const { host, settle, code, part } = await renderPart(name);
		await pointer.fill(code, 'green');
		await pointer.click(part, { position: { x: 20, y: 10 } });
		await settle();
		expect(host.value()).not.toBe('#1a7f37');
		expect(code.value).toBe(host.value()?.toUpperCase());
		expect(code).not.toHaveAttribute('aria-invalid');
	});

	it.each([
		['area', 'area'],
		['area', 'track'],
		['track', 'area'],
		['track', 'track'],
	] as const)('should leave the drag on the %s to its finger when a second one touches the %s', async (one, other) => {
		const { host, settle, area, track } = await renderColorPicker();
		const [first, second] = [one, other].map((name) => ({ area, track })[name]);
		await touch('touchStart', { 1: [first, [50, 10]] });
		await touch('touchMove', { 1: [first, [60, 10]] });
		const color = host.value();
		expect(color).not.toBe('#1a7f37');

		await touch('touchStart', { 1: [first, [60, 10]], 2: [second, [150, 5]] });
		await touch('touchMove', { 1: [first, [60, 10]], 2: [second, [180, 15]] });
		await touch('touchEnd', { 2: [second, [180, 15]] });
		await settle();
		expect(host.value()).toBe(color);
		expect(host.commits).toEqual([]);

		// The first finger goes on, and the drag ends with it alone.
		await touch('touchMove', { 1: [first, [100, 10]] });
		expect(host.value()).not.toBe(color);
		expect(host.commits).toEqual([]);
		await touch('touchEnd');
		await settle();
		expect(host.commits).toEqual([host.value()]);
	});

	it.each(['area', 'track'] as const)('should not go on with the second finger on the %s', async (name) => {
		const { host, part } = await renderPart(name);
		await touch('touchStart', { 1: [part, [50, 10]] });
		await touch('touchStart', { 1: [part, [50, 10]], 2: [part, [150, 10]] });
		await touch('touchEnd', { 1: [part, [50, 10]] });
		const color = host.value();
		expect(host.commits).toEqual([color]);
		await touch('touchMove', { 2: [part, [180, 10]] });
		await touch('touchEnd');
		expect(host.value()).toBe(color);
		expect(host.commits).toEqual([color]);
	});

	it('should start no drag beside the track of the hue', async () => {
		const { host, area, track } = await renderColorPicker();
		const hueHost = track.parentElement as HTMLElement;
		hueHost.style.paddingBottom = '20px';
		await pointer.click(hueHost, { position: { x: 100, y: 30 } });
		expect(host.picker().isDragging()).toBe(false);
		expect(host.changes).toEqual([]);

		host.picker().select('#0969da');
		expect(host.commits).toEqual(['#0969da']);
		await pointer.click(area, { position: { x: 20, y: 10 } });
		expect(host.commits).toEqual(['#0969da', host.value()]);
	});

	it.each(['area', 'track'] as const)('should end the drag on the %s when it is taken away', async (name) => {
		const { host, settle, part } = await renderPart(name);
		await touch('touchStart', { 1: [part, [50, 10]] });
		await touch('touchMove', { 1: [part, [60, 10]] });
		expect(host.commits).toEqual([]);
		host.parts.set(name === 'area' ? ['hue'] : ['area']);
		await settle();
		expect(part.isConnected).toBe(false);
		expect(host.commits).toEqual([host.value()]);
		await touch('touchEnd');

		// The picker takes the next press, here on the part that is left.
		const left = document.querySelector<HTMLElement>(
			name === 'area' ? '[data-testid="hue-track"]' : '[aria-label="Shade"]',
		);
		await pointer.click(left as HTMLElement, { position: { x: 150, y: 10 } });
		expect(host.commits).toHaveLength(2);
		expect(host.commits[1]).toBe(host.value());
	});

	it('should leave the drag on the area alone when the hue is taken away', async () => {
		const { host, settle, area, track } = await renderColorPicker();
		await pointer.click(track, { position: { x: 100, y: 10 } });
		expect(host.commits).toHaveLength(1);
		await touch('touchStart', { 1: [area, [50, 10]] });
		await touch('touchMove', { 1: [area, [60, 10]] });
		host.parts.set(['area']);
		await settle();
		expect(host.commits).toHaveLength(1);
		await touch('touchMove', { 1: [area, [90, 10]] });
		await touch('touchEnd');
		expect(host.commits).toHaveLength(2);
		expect(host.commits[1]).toBe(host.value());
	});

	it('should emit nothing when the picker is taken away in the middle of a drag', async () => {
		const fixture = TestBed.createComponent(ColorPickerTakenAway);
		fixture.detectChanges();
		const host = fixture.componentInstance;
		const area = fixture.nativeElement.querySelector('[aria-label="Shade"]') as HTMLElement;
		await touch('touchStart', { 1: [area, [50, 10]] });
		await touch('touchMove', { 1: [area, [60, 10]] });
		expect(host.picker()?.isDragging()).toBe(true);
		// Angular warns of an output that emits after its directive is destroyed (NG0953).
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		host.isShown.set(false);
		fixture.detectChanges();
		const warnings = [...warn.mock.calls];
		warn.mockRestore();
		expect(area.isConnected).toBe(false);
		expect(warnings).toEqual([]);
		expect(host.commits).toEqual([]);
		await touch('touchEnd');
	});
});
