import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { userEvent } from '@vitest/browser/context';
import { BrnTooltip } from './brn-tooltip';

// A `top` tooltip that is wider than its trigger, with the trigger pinned to the left viewport edge:
// centered above the trigger it would overflow the left edge, while there is plenty of room above.
@Component({
	imports: [BrnTooltip],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button
			style="position: fixed; left: 0; top: 200px; width: 40px; height: 24px"
			brnTooltip="A tooltip that is wider than its trigger"
			position="top"
		>
			T
		</button>
	`,
})
class LeftEdgeTooltipHost {}

const pointer = (target: Element, type: 'pointerenter' | 'pointerleave') =>
	target.dispatchEvent(new PointerEvent(type, { pointerType: 'mouse' }));

describe('BrnTooltip at a viewport edge', () => {
	// The real mouse starts at (0,0), where both the trigger and the not-yet-positioned overlay sit.
	// Linux Chrome then fires a trusted pointerenter on the overlay that the synthetic events never undo.
	beforeEach(async () => {
		const away = document.createElement('div');
		away.style.cssText = 'position:fixed;left:300px;top:400px;width:20px;height:20px';
		document.body.appendChild(away);
		await userEvent.hover(away);
		away.remove();
	});

	afterEach(() => {
		TestBed.resetTestingModule();
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('shifts a top tooltip along the edge instead of moving it to the side of the trigger', async () => {
		const fixture = TestBed.createComponent(LeftEdgeTooltipHost);
		await fixture.whenStable();
		const trigger: HTMLElement = fixture.nativeElement.querySelector('button');
		const tooltip = () => document.querySelector<HTMLElement>('[role="tooltip"]');

		pointer(trigger, 'pointerenter');
		await vi.waitFor(() => expect(tooltip()).toBeTruthy());
		await vi.waitFor(() => expect(tooltip()!.getBoundingClientRect().width).toBeGreaterThan(0));

		const triggerRect = trigger.getBoundingClientRect();
		const tooltipRect = tooltip()!.getBoundingClientRect();

		// Precondition: centered on the trigger the tooltip would not fit, so it has to flip or shift.
		expect(tooltipRect.width / 2).toBeGreaterThan(triggerRect.left + triggerRect.width / 2);

		// Still above the trigger, and fully inside the viewport.
		expect(tooltipRect.bottom).toBeLessThanOrEqual(triggerRect.top);
		expect(tooltipRect.left).toBeGreaterThanOrEqual(0);
	});
});
