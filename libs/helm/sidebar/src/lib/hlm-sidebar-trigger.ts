import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucidePanelLeft } from '@ng-icons/lucide';
import { HlmButton, provideBrnButtonConfig } from '@spartan-ng/helm/button';
import { HlmSidebarService } from './hlm-sidebar.service';

@Component({
	// eslint-disable-next-line @angular-eslint/component-selector
	selector: 'button[hlmSidebarTrigger]',
	exportAs: 'hlmSidebarTrigger',
	imports: [NgIcon],
	providers: [provideIcons({ lucidePanelLeft }), provideBrnButtonConfig({ variant: 'ghost', size: 'icon-sm' })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: HlmButton, inputs: ['variant', 'size'] }],
	host: {
		'data-slot': 'sidebar-trigger',
		'data-sidebar': 'trigger',
		type: 'button',
		'[attr.aria-expanded]': '_expanded()',
		'(click)': '_onClick()',
	},
	template: `
		<ng-icon name="lucidePanelLeft" />
		<span class="sr-only">{{ srOnlyText() }}</span>
	`,
})
export class HlmSidebarTrigger {
	private readonly _sidebarService = inject(HlmSidebarService);

	public readonly srOnlyText = input<string>('Toggle Sidebar');

	/** On mobile the sidebar opens as a sheet with its own open state. */
	protected readonly _expanded = computed(() =>
		this._sidebarService.isMobile() ? this._sidebarService.openMobile() : this._sidebarService.open(),
	);

	protected _onClick(): void {
		this._sidebarService.toggleSidebar();
	}
}
