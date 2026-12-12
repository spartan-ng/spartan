import { OverlayPositionBuilder } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnTooltip } from './brn-tooltip';
import { provideBrnTooltipDefaultOptions } from './brn-tooltip.token';

type StrategyMock = {
	withPositions: ReturnType<typeof vi.fn>;
	withViewportMargin: ReturnType<typeof vi.fn>;
	withFlexibleDimensions: ReturnType<typeof vi.fn>;
};

function createStrategyMock(): StrategyMock {
	const strategy: StrategyMock = {
		withPositions: vi.fn(),
		withViewportMargin: vi.fn(),
		withFlexibleDimensions: vi.fn(),
	};
	strategy.withPositions.mockReturnValue(strategy);
	strategy.withViewportMargin.mockReturnValue(strategy);
	strategy.withFlexibleDimensions.mockReturnValue(strategy);
	return strategy;
}

@Component({
	imports: [BrnTooltip],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnTooltip="tip">trigger</button>
	`,
})
class TooltipHost {}

@Component({
	imports: [BrnTooltip],
	providers: [provideBrnTooltipDefaultOptions({ viewportMargin: 16, flexibleDimensions: true })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnTooltip="tip">trigger</button>
	`,
})
class TooltipConfiguredHost {}

describe('BrnTooltip position strategy', () => {
	it('respects viewportMargin and flexibleDimensions defaults', () => {
		const strategyMock = createStrategyMock();
		const flexibleConnectedTo = vi.fn(() => strategyMock);

		TestBed.configureTestingModule({
			imports: [TooltipHost],
			providers: [{ provide: OverlayPositionBuilder, useValue: { flexibleConnectedTo } }],
		});

		const fixture = TestBed.createComponent(TooltipHost);
		fixture.detectChanges();
		const tooltip = fixture.debugElement.query(By.directive(BrnTooltip)).injector.get(BrnTooltip);
		const build = (tooltip as unknown as { _buildPositionStrategy(): StrategyMock })._buildPositionStrategy();

		expect(build).toBe(strategyMock);
		expect(strategyMock.withViewportMargin).toHaveBeenCalledWith(8);
		expect(strategyMock.withFlexibleDimensions).toHaveBeenCalledWith(false);
	});

	it('uses provided default options', () => {
		const strategyMock = createStrategyMock();
		TestBed.configureTestingModule({
			imports: [TooltipConfiguredHost],
			providers: [{ provide: OverlayPositionBuilder, useValue: { flexibleConnectedTo: vi.fn(() => strategyMock) } }],
		});

		const fixture = TestBed.createComponent(TooltipConfiguredHost);
		fixture.detectChanges();
		const tooltip = fixture.debugElement.query(By.directive(BrnTooltip)).injector.get(BrnTooltip);
		(tooltip as unknown as { _buildPositionStrategy(): StrategyMock })._buildPositionStrategy();

		expect(strategyMock.withViewportMargin).toHaveBeenCalledWith(16);
		expect(strategyMock.withFlexibleDimensions).toHaveBeenCalledWith(true);
	});
});
