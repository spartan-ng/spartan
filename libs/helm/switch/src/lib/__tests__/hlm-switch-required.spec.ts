import { ChangeDetectionStrategy, Component, provideZonelessChangeDetection } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { HlmSwitch } from '../hlm-switch';

@Component({
	selector: 'hlm-switch-required-host',
	imports: [HlmSwitch],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-switch inputId="terms" name="terms" required aria-label="Accept terms" />
		<hlm-switch inputId="news" aria-label="Newsletter" />
	`,
})
class HlmSwitchRequiredHost {}

describe('HlmSwitch name and required', () => {
	const setup = () => render(HlmSwitchRequiredHost, { providers: [provideZonelessChangeDetection()] });

	it('marks a required switch as aria-required', async () => {
		await setup();

		expect(screen.getByRole('switch', { name: 'Accept terms' }).getAttribute('aria-required')).toBe('true');
		expect(screen.getByRole('switch', { name: 'Newsletter' }).hasAttribute('aria-required')).toBe(false);
	});

	it('passes the name to the underlying switch', async () => {
		await setup();

		expect(screen.getByRole('switch', { name: 'Accept terms' }).getAttribute('name')).toBe('terms');
	});
});
