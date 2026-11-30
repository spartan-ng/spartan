import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmSwitch } from '../hlm-switch';

@Component({
	selector: 'hlm-switch-host',
	imports: [ReactiveFormsModule, HlmFieldImports, HlmSwitch],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form [formGroup]="form">
			<div hlmField>
				<label hlmFieldLabel for="notifications">Notifications *</label>
				<hlm-switch inputId="notifications" formControlName="notify" aria-describedby="notify-hint" />
				<p hlmFieldDescription>Enables desktop notifications.</p>
				<hlm-field-error>Enable notifications to continue.</hlm-field-error>
			</div>
			<p id="notify-hint">Can be changed later in settings.</p>
		</form>
	`,
})
class HlmSwitchHost {
	public readonly form = new FormGroup({
		notify: new FormControl(false, { validators: [Validators.requiredTrue] }),
	});
}

describe('HlmSwitch form integration', () => {
	let fixture: ReturnType<typeof TestBed.createComponent>;

	beforeEach(() => {
		TestBed.configureTestingModule({
			imports: [HlmSwitchHost],
			providers: [provideZonelessChangeDetection()],
		});
		fixture = TestBed.createComponent(HlmSwitchHost);
		fixture.autoDetectChanges();
	});

	it('merges consumer and Field descriptions on the switch button', async () => {
		const host = fixture.componentInstance as HlmSwitchHost;

		const description: HTMLElement | null = fixture.nativeElement.querySelector('[data-slot="field-description"]');
		const error: HTMLElement | null = fixture.nativeElement.querySelector('[data-slot="field-error"]');
		const button = fixture.nativeElement.querySelector('button[role="switch"]');

		expect(host.form.invalid).toBeTruthy();
		expect(description).toBeTruthy();
		expect(error).toBeTruthy();

		expect(button).toHaveAttribute('aria-describedby', `notify-hint ${description!.id}`);
		expect(button.closest('hlm-switch')).not.toHaveAttribute('aria-describedby');

		// The error id is registered by the field once it becomes visible; the switch must pick it up reactively.
		host.form.markAllAsTouched();
		host.form.get('notify')?.updateValueAndValidity();
		await fixture.whenStable();

		expect(button).toHaveAttribute('aria-describedby', `notify-hint ${description!.id} ${error!.id}`);
		expect(button).toHaveAttribute('aria-invalid', 'true');
	});
});
