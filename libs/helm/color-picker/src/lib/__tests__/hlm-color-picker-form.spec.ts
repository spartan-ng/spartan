import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { userEvent } from '@vitest/browser/context';
import { HlmColorPickerImports } from '../../index';

@Component({
	selector: 'hlm-color-picker-form-host',
	imports: [HlmColorPickerImports, HlmFieldImports, HlmPopoverImports, ReactiveFormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField>
				<!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -->
				<label hlmFieldLabel>Color *</label>
				<hlm-color-picker formControlName="value">
					<hlm-color-picker-trigger buttonId="color" />
					<hlm-color-picker-content *hlmPopoverPortal>
						<hlm-color-swatches aria-label="Ready colors" />
						<hlm-color-area aria-label="Shade" />
						<hlm-color-hue aria-label="Hue" />
						<hlm-color-code />
						<button hlmColorClear>No color</button>
					</hlm-color-picker-content>
				</hlm-color-picker>
				<hlm-field-error>Choose a color before continuing.</hlm-field-error>
			</div>
		</form>
	`,
})
class HlmColorPickerFormHost {
	public readonly form = new FormGroup({
		value: new FormControl<string | null>(null, { validators: [Validators.required] }),
	});
}

describe('HlmColorPicker form integration', () => {
	function setup() {
		TestBed.configureTestingModule({ imports: [HlmColorPickerFormHost] });
		const fixture = TestBed.createComponent(HlmColorPickerFormHost);
		fixture.detectChanges();
		const trigger = fixture.nativeElement.querySelector('#color') as HTMLButtonElement;
		return { fixture, form: fixture.componentInstance.form, trigger };
	}

	it('associates the label of the field with the trigger', () => {
		const { fixture } = setup();
		expect(fixture.nativeElement.querySelector('label').htmlFor).toBe('color');
	});

	it('keeps the label of the field once the popover has closed', async () => {
		const { fixture } = setup();
		const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;
		const dialog = () => document.querySelector('[role="dialog"]');
		const isOpen = () => vi.waitFor(() => expect(dialog()?.contains(document.activeElement)).toBe(true));
		label.click();
		await isOpen();
		await userEvent.keyboard('{Escape}');
		await vi.waitFor(() => expect(dialog()).toBeNull());
		await fixture.whenStable();
		expect(label.htmlFor).toBe('color');
		label.click();
		await isOpen();
	});

	it('marks the trigger aria-invalid when the control is invalid', () => {
		const { fixture, form, trigger } = setup();
		expect(trigger.getAttribute('aria-invalid')).toBeNull();
		form.markAllAsTouched();
		form.controls.value.updateValueAndValidity();
		fixture.detectChanges();
		expect(form.invalid).toBe(true);
		expect(trigger.getAttribute('aria-invalid')).toBe('true');
	});

	it('disables the trigger with the control', () => {
		const { fixture, form, trigger } = setup();
		form.disable();
		fixture.detectChanges();
		expect(trigger.disabled).toBe(true);
	});
});
