import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnSliderImports } from '../../index';
import { ReactiveFormSlider } from './brn-slider-states';

@Component({
	imports: [BrnSliderImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			brnSlider
			#slider="brnSlider"
			[min]="10"
			[preventStepOverThumb]="true"
			[minStepsBetweenThumbs]="minSteps"
			[formControl]="control"
		>
			<div brnSliderTrack><div brnSliderRange></div></div>
			@for (i of slider.thumbIndexes(); track i) {
				<span brnSliderThumb></span>
			}
		</div>
	`,
})
class NullableFormSlider {
	public readonly control = new FormControl<number[] | null>(null);
	public minSteps = 0;
}

const thumbValues = (container: Element) =>
	Array.from(container.querySelectorAll('[role="slider"]')).map((thumb) => thumb.getAttribute('aria-valuenow'));

async function setupSlider() {
	const { fixture, getByTestId, container } = await render(ReactiveFormSlider);
	fixture.detectChanges();

	const thumb = container.querySelector('[role="slider"]') as HTMLElement;

	return {
		fixture,
		thumb,
		changeValueBtn: getByTestId('change-value-btn'),
		valueIndicatorPre: getByTestId('value-indicator-pre'),
	};
}

describe('Reactive Form Slider State', () => {
	it('should reflect correct initial values', async () => {
		const { thumb, valueIndicatorPre } = await setupSlider();

		expect(valueIndicatorPre.textContent?.trim()).toBe('Temperature: 46');
		expect(thumb.getAttribute('aria-valuenow')?.trim()).toBe('46');
		expect(thumb.getAttribute('aria-valuemin')?.trim()).toBe('0');
		expect(thumb.getAttribute('aria-valuemax')?.trim()).toBe('100');
	});

	it('should update correctly when selecting a value within bounds', async () => {
		const { fixture, thumb, valueIndicatorPre } = await setupSlider();

		expect(valueIndicatorPre.textContent?.trim()).toBe('Temperature: 46');

		fixture.componentInstance.changeValue(25);
		fixture.detectChanges();
		await fixture.whenStable();

		expect(valueIndicatorPre.textContent?.trim()).toBe('Temperature: 25');
		expect(thumb.getAttribute('aria-valuenow')?.trim()).toBe('25');
	});

	it('should clamp thumb to min when selecting a value below min', async () => {
		const { fixture, thumb, valueIndicatorPre } = await setupSlider();

		expect(valueIndicatorPre.textContent?.trim()).toBe('Temperature: 46');

		fixture.componentInstance.changeValue(-25);
		fixture.detectChanges();
		await fixture.whenStable();

		expect(valueIndicatorPre.textContent?.trim()).toBe('Temperature: -25'); // Control value
		expect(thumb.getAttribute('aria-valuenow')?.trim()).toBe('0'); // Clamped thumb
	});

	it('should clamp thumb to max when selecting a value above max', async () => {
		const { fixture, thumb, valueIndicatorPre } = await setupSlider();

		expect(valueIndicatorPre.textContent?.trim()).toBe('Temperature: 46');

		fixture.componentInstance.changeValue(225);
		fixture.detectChanges();
		await fixture.whenStable();

		expect(valueIndicatorPre.textContent?.trim()).toBe('Temperature: 225'); // Control value
		expect(thumb.getAttribute('aria-valuenow')?.trim()).toBe('100'); // Clamped thumb
	});

	it('should update via button click and clamp thumb accordingly', async () => {
		const { fixture, thumb, valueIndicatorPre, changeValueBtn } = await setupSlider();

		expect(valueIndicatorPre.textContent?.trim()).toBe('Temperature: 46');

		await userEvent.click(changeValueBtn);
		fixture.detectChanges();
		await fixture.whenStable();

		expect(valueIndicatorPre.textContent?.trim()).toBe('Temperature: 24');
		expect(thumb.getAttribute('aria-valuenow')?.trim()).toBe('24');
	});

	it('should render a thumb at min when the control starts as null', async () => {
		const { fixture, container } = await render(NullableFormSlider);
		await fixture.whenStable();

		expect(thumbValues(container)).toEqual(['10']);
	});

	it.each([
		{ value: [40], expected: ['10'] },
		{ value: [20, 80], expected: ['10', '10'] },
	])('should move the thumbs of $value to min when the control is reset', async ({ value, expected }) => {
		const { fixture, container } = await render(NullableFormSlider);
		fixture.componentInstance.control.setValue(value);
		await fixture.whenStable();
		expect(thumbValues(container)).toEqual(value.map(String));

		fixture.componentInstance.control.reset();
		await fixture.whenStable();

		expect(thumbValues(container)).toEqual(expected);
	});

	it.each([0, 1])(
		'should separate the thumbs on a track click after a reset with a minimum of %i steps',
		async (steps) => {
			const { fixture, container } = await render(NullableFormSlider, { componentProperties: { minSteps: steps } });
			const { control } = fixture.componentInstance;
			control.setValue([20, 80]);
			await fixture.whenStable();
			control.reset();
			await fixture.whenStable();

			const track = container.querySelector<HTMLElement>('[brnSliderTrack]')!;
			track.setPointerCapture = () => undefined;
			track.getBoundingClientRect = () => ({ left: 0, right: 90, width: 90 }) as DOMRect;
			track.dispatchEvent(new MouseEvent('pointerdown', { clientX: 40, bubbles: true }));

			expect(control.value).toEqual([10, 50]);
		},
	);
});
