import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { HlmInput } from '@spartan-ng/helm/input';
import { render } from '@testing-library/angular';
import { HlmField } from '../hlm-field';
import { HlmFieldError } from '../hlm-field-error';
import { HlmFieldLabel } from '../hlm-field-label';

@Component({
	selector: 'hlm-force-show-error-host',
	imports: [HlmField, HlmFieldLabel, HlmFieldError, HlmInput],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmField>
			<label hlmFieldLabel for="email">Email</label>
			<input hlmInput id="email" />
			<hlm-field-error [forceShow]="serverError()">This email is already taken.</hlm-field-error>
		</div>
	`,
})
class HlmForceShowErrorHost {
	public readonly serverError = signal(true);
}

describe('HlmField error association', () => {
	it('adds a force-shown error to the control aria-describedby while it is shown', async () => {
		const view = await render(HlmForceShowErrorHost, { providers: [provideZonelessChangeDetection()] });

		const input = view.container.querySelector<HTMLInputElement>('input')!;
		const error = view.container.querySelector<HTMLElement>('[data-slot="field-error"]')!;

		expect(error.hidden).toBe(false);
		expect((input.getAttribute('aria-describedby') ?? '').split(' ')).toContain(error.id);

		view.fixture.componentInstance.serverError.set(false);
		await view.fixture.whenStable();

		expect(error.hidden).toBe(true);
		expect((input.getAttribute('aria-describedby') ?? '').split(' ')).not.toContain(error.id);
	});
});
