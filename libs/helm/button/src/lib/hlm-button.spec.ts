import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { HlmButton } from './hlm-button';

@Component({
	imports: [HlmButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button hlmBtn tabindex="-1" [disabled]="disabled()">Static</button>
		<button hlmBtn [tabindex]="tabIndex()" [disabled]="disabled()">Bound</button>
		<button hlmBtn>Native default</button>
	`,
})
class TabIndexHost {
	public readonly disabled = signal(false);
	public readonly tabIndex = signal(2);
}

describe('HlmButton tabindex', () => {
	it('preserves a static tabindex and the native default', async () => {
		await render(TabIndexHost);
		expect(screen.getByRole('button', { name: 'Static' }).getAttribute('tabindex')).toBe('-1');
		const native = screen.getByRole('button', { name: 'Native default' });
		expect(native.getAttribute('tabindex')).toBeNull();
		expect(native.tabIndex).toBe(0);
	});

	it('restores the latest bound tabindex after disabling the button', async () => {
		const view = await render(TabIndexHost);
		const button = screen.getByRole('button', { name: 'Bound' });
		expect(button.getAttribute('tabindex')).toBe('2');
		view.fixture.componentInstance.disabled.set(true);
		view.fixture.componentInstance.tabIndex.set(0);
		view.detectChanges();
		expect(button.getAttribute('tabindex')).toBe('-1');
		view.fixture.componentInstance.disabled.set(false);
		view.detectChanges();
		expect(button.getAttribute('tabindex')).toBe('0');
	});
});
