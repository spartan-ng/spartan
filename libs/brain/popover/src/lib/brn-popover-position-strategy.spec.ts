import { OverlayPositionBuilder } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, ElementRef, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover } from './brn-popover';
import { provideBrnPopoverConfig } from './brn-popover.token';

type StrategyMock = {
	withPositions: ReturnType<typeof vi.fn>;
	withViewportMargin: ReturnType<typeof vi.fn>;
	withFlexibleDimensions: ReturnType<typeof vi.fn>;
	withPush: ReturnType<typeof vi.fn>;
	withLockedPosition: ReturnType<typeof vi.fn>;
};

function createStrategyMock(): StrategyMock {
	const strategy: StrategyMock = {
		withPositions: vi.fn(),
		withViewportMargin: vi.fn(),
		withFlexibleDimensions: vi.fn(),
		withPush: vi.fn(),
		withLockedPosition: vi.fn(),
	};
	strategy.withPositions.mockReturnValue(strategy);
	strategy.withViewportMargin.mockReturnValue(strategy);
	strategy.withFlexibleDimensions.mockReturnValue(strategy);
	strategy.withPush.mockReturnValue(strategy);
	strategy.withLockedPosition.mockReturnValue(strategy);
	return strategy;
}

@Component({
	imports: [BrnPopover],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover></div>
	`,
})
class PopoverHost {
	public readonly popover = viewChild.required(BrnPopover);
}

function getPositionStrategy(popover: BrnPopover) {
	return (popover as unknown as { getPositionStrategy(): StrategyMock }).getPositionStrategy();
}

describe('BrnPopover position strategy', () => {
	let strategyMock: StrategyMock;
	let flexibleConnectedTo: ReturnType<typeof vi.fn>;

	beforeEach(() => {
		strategyMock = createStrategyMock();
		flexibleConnectedTo = vi.fn(() => strategyMock);
		TestBed.configureTestingModule({
			imports: [PopoverHost],
			providers: [{ provide: OverlayPositionBuilder, useValue: { flexibleConnectedTo } }],
		});
	});

	it('applies a viewport margin and keeps push off by default', () => {
		const fixture = TestBed.createComponent(PopoverHost);
		fixture.detectChanges();
		const popover = fixture.componentInstance.popover();
		popover.setOrigin(new ElementRef(document.createElement('button')));

		getPositionStrategy(popover);

		expect(strategyMock.withViewportMargin).toHaveBeenCalledWith(8);
		expect(strategyMock.withFlexibleDimensions).toHaveBeenCalledWith(false);
		expect(strategyMock.withPush).toHaveBeenCalledWith(false);
		expect(strategyMock.withLockedPosition).not.toHaveBeenCalled();
	});

	it('can opt into push with locked position', () => {
		strategyMock = createStrategyMock();
		flexibleConnectedTo = vi.fn(() => strategyMock);
		TestBed.resetTestingModule();
		TestBed.configureTestingModule({
			imports: [PopoverHost],
			providers: [
				{ provide: OverlayPositionBuilder, useValue: { flexibleConnectedTo } },
				provideBrnPopoverConfig({ push: true, lockedPosition: true, viewportMargin: 12 }),
			],
		});

		const fixture = TestBed.createComponent(PopoverHost);
		fixture.detectChanges();
		const popover = fixture.componentInstance.popover();
		popover.setOrigin(new ElementRef(document.createElement('button')));

		getPositionStrategy(popover);

		expect(strategyMock.withViewportMargin).toHaveBeenCalledWith(12);
		expect(strategyMock.withPush).toHaveBeenCalledWith(true);
		expect(strategyMock.withLockedPosition).toHaveBeenCalledWith(true);
	});
});
