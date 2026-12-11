import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { HlmSidebarTrigger } from './hlm-sidebar-trigger';
import { HlmSidebarService } from './hlm-sidebar.service';
import { provideHlmSidebarConfig } from './hlm-sidebar.token';

@Component({
	imports: [HlmSidebarTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form>
			<!-- eslint-disable-next-line @angular-eslint/template/elements-content -- the trigger renders its own icon and label -->
			<button hlmSidebarTrigger></button>
		</form>
	`,
})
class SidebarTriggerHost {
	public readonly sidebar = inject(HlmSidebarService);
}

function mockViewport(mobile: boolean): void {
	vi.spyOn(window, 'matchMedia').mockImplementation(
		(query: string) =>
			({
				matches: mobile,
				media: query,
				onchange: null,
				addEventListener: vi.fn(),
				removeEventListener: vi.fn(),
				addListener: vi.fn(),
				removeListener: vi.fn(),
				dispatchEvent: vi.fn(),
			}) as MediaQueryList,
	);
}

describe('HlmSidebarTrigger', () => {
	const setup = async () => {
		const view = await render(SidebarTriggerHost, { providers: [provideHlmSidebarConfig({ defaultOpen: true })] });
		view.detectChanges();
		return { ...view, trigger: screen.getByRole('button', { name: 'Toggle Sidebar' }) };
	};

	afterEach(() => vi.restoreAllMocks());

	it('reports whether the sidebar is expanded on desktop', async () => {
		mockViewport(false);
		const { detectChanges, trigger } = await setup();

		expect(trigger.getAttribute('aria-expanded')).toBe('true');

		trigger.click();
		detectChanges();
		expect(trigger.getAttribute('aria-expanded')).toBe('false');
	});

	it('reports whether the mobile sheet is open on mobile', async () => {
		mockViewport(true);
		const { detectChanges, trigger } = await setup();

		expect(trigger.getAttribute('aria-expanded')).toBe('false');

		trigger.click();
		detectChanges();
		expect(trigger.getAttribute('aria-expanded')).toBe('true');
	});

	it('is type="button" so it does not submit an enclosing form', async () => {
		mockViewport(false);
		const { trigger } = await setup();

		expect(trigger.getAttribute('type')).toBe('button');
	});
});
