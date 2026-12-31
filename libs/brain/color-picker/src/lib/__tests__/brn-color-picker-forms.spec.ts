import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { render } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { userEvent as browserUserEvent } from '@vitest/browser/context';
import { BrnColorPickerImports, type BrnColorValue } from '../../index';
import { SWATCHES } from './brn-color-picker-states';

@Component({
	imports: [BrnColorPickerImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnColorPicker [formControl]="control" [swatches]="swatches">
			<div brnColorSwatches aria-label="Colors">
				@for (option of swatches; track option.label) {
					<button [brnColorSwatch]="option.value">{{ option.label }}</button>
				}
			</div>
		</div>
		<button>After</button>
	`,
})
class ReactiveFormColorPicker {
	public readonly swatches = SWATCHES;
	public readonly control = new FormControl<BrnColorValue>('#0969da');
}

@Component({
	imports: [BrnColorPickerImports, FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnColorPicker [(ngModel)]="color" [swatches]="swatches">
			<div brnColorSwatches aria-label="Colors">
				@for (option of swatches; track option.label) {
					<button [brnColorSwatch]="option.value">{{ option.label }}</button>
				}
			</div>
		</div>
	`,
})
class TemplateDrivenColorPicker {
	public readonly swatches = SWATCHES;
	public readonly color = signal<BrnColorValue>('#cf222e');
}

@Component({
	imports: [BrnColorPickerImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="$event.preventDefault(); submits.push(color())">
			<div brnColorPicker [(value)]="color" (valueCommit)="commits.push($event)">
				<div brnColorArea aria-label="Shade">
					<div brnColorAreaThumb>
						<input brnColorAreaInput="saturation" aria-label="Saturation" />
						<input brnColorAreaInput="brightness" aria-label="Brightness" />
					</div>
				</div>
				<input brnColorInput aria-label="Code" />
			</div>
			<input aria-label="Other" />
			<button>Submit</button>
		</form>
	`,
})
class ColorPickerInsideForm {
	public readonly color = signal<BrnColorValue>('#0969da');
	public readonly commits: BrnColorValue[] = [];
	public readonly submits: BrnColorValue[] = [];
}

describe('BrnColorPicker forms', () => {
	const user = userEvent.setup();

	it('should be a control of a reactive form', async () => {
		const view = await render(ReactiveFormColorPicker);
		const { control } = view.fixture.componentInstance;
		await view.fixture.whenStable();
		expect(view.getByRole('radio', { checked: true })).toHaveAccessibleName('blue, #0969DA');

		await user.click(view.getByRole('radio', { name: /^red/ }));
		expect(control.value).toBe('#cf222e');
		expect(control.touched).toBe(false);
		await user.click(view.getByRole('button', { name: 'After' }));
		expect(control.touched).toBe(true);

		control.setValue(null);
		control.disable();
		view.detectChanges();
		await view.fixture.whenStable();
		expect(view.getByRole('radio', { checked: true })).toHaveAccessibleName('Automatic');
		expect(view.getByRole('radio', { name: /^red/ })).toBeDisabled();
	});

	it('should be a control of a template-driven form', async () => {
		const view = await render(TemplateDrivenColorPicker);
		await view.fixture.whenStable();
		view.detectChanges();
		expect(view.getByRole('radio', { checked: true })).toHaveAccessibleName('red, #CF222E');
		await user.click(view.getByRole('radio', { name: /^gold/ }));
		expect(view.fixture.componentInstance.color()).toBe('#bf8700');
	});

	describe('Enter inside a form', () => {
		// The events of the browser itself: only they submit a form and report a change.
		const browser = browserUserEvent.setup();

		async function setup() {
			const view = await render(ColorPickerInsideForm);
			await view.fixture.whenStable();
			const settle = async () => {
				view.detectChanges();
				await view.fixture.whenStable();
			};
			return {
				view,
				settle,
				host: view.fixture.componentInstance,
				code: view.getByLabelText<HTMLInputElement>('Code'),
			};
		}

		it.each([
			['#1a7f38', '{Enter}'],
			['#1A7F38', '{Enter}'],
			['#1a7f38', '{Shift>}{Enter}{/Shift}'],
		])('should take the code "%s" once with %s and not submit', async (text, keys) => {
			const { view, settle, host, code } = await setup();
			await browser.fill(code, text);
			await browser.keyboard(keys);
			await settle();
			expect(host.color()).toBe('#1a7f38');
			expect(code.value).toBe('#1A7F38');
			expect(host.commits).toEqual(['#1a7f38']);

			await browser.click(view.getByLabelText('Other'));
			await settle();
			expect(host.commits).toEqual(['#1a7f38']);
			expect(code.value).toBe('#1A7F38');
			expect(host.submits).toEqual([]);
		});

		it('should keep a text that is no color, marked as invalid, and not submit', async () => {
			const { view, settle, host, code } = await setup();
			await browser.fill(code, 'green');
			await browser.keyboard('{Enter}');
			await settle();
			expect(code.value).toBe('green');
			expect(code).toHaveAttribute('aria-invalid', 'true');

			await browser.click(view.getByLabelText('Other'));
			await settle();
			expect(code.value).toBe('green');
			expect(code).toHaveAttribute('aria-invalid', 'true');
			expect(host.color()).toBe('#0969da');
			expect(host.commits).toEqual([]);
			expect(host.submits).toEqual([]);
		});

		it.each(['Saturation', 'Brightness'])('should not submit on the handle of "%s"', async (name) => {
			const { view, host } = await setup();
			view.getByRole('slider', { name }).focus();
			await browser.keyboard('{Enter}{Shift>}{Enter}{/Shift}{Control>}{Enter}{/Control}{Alt>}{Enter}{/Alt}');
			expect(host.submits).toEqual([]);
			// The form does submit with Enter elsewhere.
			view.getByLabelText('Other').focus();
			await browser.keyboard('{Enter}');
			expect(host.submits).toEqual(['#0969da']);
		});
	});
});
