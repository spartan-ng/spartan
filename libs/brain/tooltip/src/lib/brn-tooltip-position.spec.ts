import { BRN_TOOLTIP_FALLBACK_POSITIONS, getTooltipSideOffset } from './brn-tooltip-position';

describe('getTooltipSideOffset', () => {
	it('offsets each placement along its own axis', () => {
		expect(getTooltipSideOffset('top', 8)).toEqual({ x: 0, y: -8 });
		expect(getTooltipSideOffset('bottom', 8)).toEqual({ x: 0, y: 8 });
		expect(getTooltipSideOffset('left', 8)).toEqual({ x: -8, y: 0 });
		expect(getTooltipSideOffset('right', 8)).toEqual({ x: 8, y: 0 });
	});

	it('keeps explicit and negative offsets', () => {
		expect(getTooltipSideOffset('bottom', 0)).toEqual({ x: 0, y: 0 });
		expect(getTooltipSideOffset('bottom', -4)).toEqual({ x: 0, y: -4 });
	});
});

describe('BRN_TOOLTIP_FALLBACK_POSITIONS', () => {
	it('only falls back to the opposite side of the preferred position', () => {
		expect(BRN_TOOLTIP_FALLBACK_POSITIONS).toEqual({
			top: ['bottom'],
			bottom: ['top'],
			left: ['right'],
			right: ['left'],
		});
	});
});
