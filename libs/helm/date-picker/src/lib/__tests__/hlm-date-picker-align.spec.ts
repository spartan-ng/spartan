import { ChangeDetectionStrategy, Component, type Type, input, viewChild } from '@angular/core';
import { render } from '@testing-library/angular';
import { HlmDatePickerImports } from '../../index';
import { HlmDatePicker } from '../hlm-date-picker';

const flush = async () => {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => setTimeout(resolve, 0));
};

@Component({
	selector: 'hlm-date-picker-align-host',
	imports: [HlmDatePickerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-date-picker [align]="align()">
			<hlm-date-picker-input style="display: block; width: 400px" />
		</hlm-date-picker>
	`,
})
class DatePickerAlignHost {
	public readonly align = input<'start' | 'center' | 'end'>('center');
	public readonly datePicker = viewChild.required(HlmDatePicker);
}

@Component({
	selector: 'hlm-date-picker-default-align-host',
	imports: [HlmDatePickerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-date-picker>
			<hlm-date-picker-input style="display: block; width: 400px" />
		</hlm-date-picker>
	`,
})
class DatePickerDefaultAlignHost {
	public readonly datePicker = viewChild.required(HlmDatePicker);
}

describe('HlmDatePicker popup alignment', () => {
	beforeEach(() => {
		// Give the CDK room to honor end/start alignment without opposite-edge fallbacks.
		vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(2000);
		vi.spyOn(window, 'innerHeight', 'get').mockReturnValue(2000);
	});

	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
		vi.restoreAllMocks();
	});

	const mockTriggerRect = (trigger: HTMLElement, left: number, width = 400) => {
		const height = 40;
		const top = 100;
		vi.spyOn(trigger, 'getBoundingClientRect').mockReturnValue({
			left,
			right: left + width,
			top,
			bottom: top + height,
			width,
			height,
			x: left,
			y: top,
			toJSON: () => ({}),
		} as DOMRect);
	};

	const openAndMeasure = async (
		host: Type<DatePickerAlignHost | DatePickerDefaultAlignHost>,
		inputs?: { align: 'start' | 'center' | 'end' },
		triggerLeft?: number,
	) => {
		const view = await render(host, { inputs });

		const trigger = view.container.querySelector('hlm-date-picker-input') as HTMLElement;
		if (triggerLeft !== undefined) {
			mockTriggerRect(trigger, triggerLeft);
		}

		view.fixture.componentInstance.datePicker().open();
		view.detectChanges();
		await flush();
		view.detectChanges();

		const pane = document.querySelector('.cdk-overlay-pane') as HTMLElement;
		expect(pane).toBeTruthy();
		return { trigger: trigger.getBoundingClientRect(), pane: pane.getBoundingClientRect() };
	};

	it('aligns the popup with the start of the trigger', async () => {
		const { trigger, pane } = await openAndMeasure(DatePickerAlignHost, { align: 'start' });
		expect(Math.abs(pane.left - trigger.left)).toBeLessThanOrEqual(1);
	});

	it('aligns the popup with the end of the trigger', async () => {
		const { trigger, pane } = await openAndMeasure(DatePickerAlignHost, { align: 'end' }, 800);
		expect(Math.abs(pane.right - trigger.right)).toBeLessThanOrEqual(1);
	});

	it('centers the popup on the trigger by default', async () => {
		const { trigger, pane } = await openAndMeasure(DatePickerDefaultAlignHost);
		const triggerCenter = trigger.left + trigger.width / 2;
		const paneCenter = pane.left + pane.width / 2;
		expect(Math.abs(paneCenter - triggerCenter)).toBeLessThanOrEqual(1);
	});
});
