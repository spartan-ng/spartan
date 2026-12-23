import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { BrnPopover, BrnPopoverContent, provideBrnPopoverDefaultOptions } from '@spartan-ng/brain/popover';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { page } from '@vitest/browser/context';
import { BrnSelect } from './brn-select';
import { BrnSelectContent } from './brn-select-content';
import { BrnSelectItem } from './brn-select-item';
import { BrnSelectList } from './brn-select-list';
import { BrnSelectScrollUp } from './brn-select-scroll-up';
import { BrnSelectTrigger } from './brn-select-trigger';

@Component({
	imports: [BrnPopover, BrnPopoverContent, BrnSelect, BrnSelectContent, BrnSelectItem, BrnSelectList, BrnSelectTrigger],
	providers: [provideBrnPopoverDefaultOptions({ role: null })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover brnSelect [disabled]="disabled()" [value]="value()" (valueChange)="onChange($event)">
			<button brnSelectTrigger>{{ value() }}</button>
			<ng-template brnPopoverContent>
				<div brnSelectContent>
					<div brnSelectList>
						<div brnSelectItem value="apple">Apple</div>
						<div brnSelectItem value="orange">Orange</div>
					</div>
				</div>
			</ng-template>
		</div>
	`,
})
class SelectHost {
	public readonly disabled = signal(false);
	public readonly value = signal('apple');
	public readonly select = viewChild.required(BrnSelect);
	public readonly onChange = vi.fn((value: string) => this.value.set(value));
}

describe('BrnSelect disabled while open', () => {
	it.each(['input', 'form control'])('ignores option clicks after disabling through its %s', async (source) => {
		const view = await render(SelectHost);
		const host = view.fixture.componentInstance;
		const user = userEvent.setup();
		const trigger = screen.getByRole('combobox');

		await user.click(trigger);
		const orange = await screen.findByRole('option', { name: 'Orange' });

		if (source === 'input') {
			host.disabled.set(true);
		} else {
			host.select().setDisabledState(true);
		}
		view.detectChanges();

		expect(trigger).toBeDisabled();
		expect(trigger).toHaveAttribute('aria-expanded', 'true');
		await user.click(orange);
		expect(host.value()).toBe('apple');
		expect(host.onChange).not.toHaveBeenCalled();
		expect(orange).toHaveAttribute('aria-disabled', 'true');
	});
});

// Like hlm-select-trigger: with the trigger in its own view, the option is revealed before the overlay
// limits the panel height.
@Component({
	selector: 'brn-select-trigger-wrapper',
	imports: [BrnSelectTrigger],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button brnSelectTrigger>Open</button>
	`,
})
class SelectTriggerWrapper {}

@Component({
	imports: [
		BrnPopover,
		BrnPopoverContent,
		BrnSelect,
		BrnSelectContent,
		BrnSelectItem,
		BrnSelectList,
		SelectTriggerWrapper,
	],
	providers: [provideBrnPopoverDefaultOptions({ role: null })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover brnSelect [value]="value()" [style.margin-top.px]="offsetTop()">
			<brn-select-trigger-wrapper />
			<ng-template brnPopoverContent>
				<div
					brnSelectContent
					data-testid="panel"
					style="position: relative; overflow-y: auto"
					[style.height]="height()"
					[style.max-height]="maxHeight()"
				>
					@if (showList()) {
						<div brnSelectList>
							@for (item of items(); track item) {
								<div brnSelectItem style="height: 30px" [value]="item">Item {{ item }}</div>
							}
						</div>
					} @else {
						<div [style.height.px]="loadingHeight()">Loading</div>
					}
				</div>
			</ng-template>
		</div>
	`,
})
class ScrollableSelectHost {
	public readonly value = signal<number | null>(null);
	public readonly offsetTop = signal(0);
	public readonly height = signal<string | null>(null);
	public readonly showList = signal(true);
	public readonly loadingHeight = signal(30);
	public readonly maxHeight = signal<string | null>('100px');
	public readonly items = signal(range(2));
	public readonly content = viewChild(BrnSelectContent);
	public readonly popover = viewChild.required(BrnPopover);
}

@Component({
	imports: [
		BrnPopover,
		BrnPopoverContent,
		BrnSelect,
		BrnSelectContent,
		BrnSelectItem,
		BrnSelectList,
		BrnSelectScrollUp,
		SelectTriggerWrapper,
	],
	providers: [provideBrnPopoverDefaultOptions({ role: null })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover brnSelect>
			<brn-select-trigger-wrapper />
			<ng-template brnPopoverContent>
				<div
					#content="brnSelectContent"
					brnSelectContent
					data-testid="panel"
					style="position: relative; height: 200px; overflow-y: auto"
				>
					<div
						brnSelectScrollUp
						style="position: sticky; top: 0; height: 24px"
						[style.display]="content.showScrollUp() ? 'block' : 'none'"
					></div>
					<div brnSelectList>
						@for (item of items; track item) {
							<div brnSelectItem style="height: 30px" [value]="item">Item {{ item }}</div>
						}
					</div>
				</div>
			</ng-template>
		</div>
	`,
})
class ScrollUpButtonHost {
	public readonly items = range(30);
}

function range(count: number): number[] {
	return Array.from({ length: count }, (_, index) => index + 1);
}

describe('BrnSelect scroll state', () => {
	const viewport = { width: window.innerWidth, height: window.innerHeight };

	afterEach(async () => {
		vi.restoreAllMocks();
		await page.viewport(viewport.width, viewport.height);
	});

	async function openSelect(setup?: (host: ScrollableSelectHost) => void) {
		const view = await render(ScrollableSelectHost);
		const host = view.fixture.componentInstance;
		setup?.(host);
		view.detectChanges();

		const user = userEvent.setup();
		await user.click(screen.getByRole('combobox'));
		const panel = await screen.findByTestId('panel');
		await settle();

		return { view, host, user, panel };
	}

	// Long enough for the overlay to reposition and for resize notifications to be handled.
	const settle = () => new Promise((resolve) => setTimeout(resolve, 100));

	it('updates when options are added or removed after opening', async () => {
		const { host } = await openSelect();
		expect(host.content()?.showScrollDown()).toBe(false);

		host.items.set(range(20));
		await vi.waitFor(() => expect(host.content()?.showScrollDown()).toBe(true));

		host.items.set(range(2));
		await vi.waitFor(() => expect(host.content()?.showScrollDown()).toBe(false));
	});

	it('updates scroll buttons when a list is added after opening a fixed-height panel', async () => {
		const { host, panel } = await openSelect((host) => {
			host.height.set('100px');
			host.showList.set(false);
			host.items.set(range(20));
		});
		expect(host.content()?.showScrollDown()).toBe(false);

		host.showList.set(true);
		await vi.waitFor(() => expect(host.content()?.showScrollDown()).toBe(true));
		expect(panel.clientHeight).toBe(100);
		expect(panel.scrollTop).toBe(0);
	});

	it('unobserves a removed list and measures its replacement without moving the scroll position', async () => {
		const unobserve = vi.spyOn(ResizeObserver.prototype, 'unobserve');
		const { host, panel } = await openSelect((host) => {
			host.height.set('100px');
			host.items.set(range(20));
			// Keep the selected option in view at the offset used below. The key manager independently
			// reveals the selection when new items are registered.
			host.value.set(4);
		});
		const originalList = screen.getByRole('listbox');

		panel.scrollTop = 60;
		await vi.waitFor(() => expect(host.content()?.showScrollUp()).toBe(true));

		// Keep the panel scrollable while the list is absent, so the browser can retain the offset.
		host.loadingHeight.set(600);
		host.showList.set(false);
		await vi.waitFor(() => expect(unobserve).toHaveBeenCalledWith(originalList));
		expect(panel.scrollTop).toBe(60);

		host.showList.set(true);
		const replacement = await screen.findByRole('listbox');
		expect(replacement).not.toBe(originalList);
		await settle();
		expect(panel.scrollTop).toBe(60);

		host.items.set(range(3));
		await vi.waitFor(() => expect(host.content()?.showScrollDown()).toBe(false));
		host.items.set(range(20));
		await vi.waitFor(() => expect(host.content()?.showScrollDown()).toBe(true));
	});

	it('keeps an upward step when the pane style changes before the scroll event', async () => {
		const { host, panel } = await openSelect((host) => host.items.set(range(20)));
		panel.scrollTop = 60;
		await vi.waitFor(() => expect(host.content()?.showScrollUp()).toBe(true));

		host.content()?.scrollUp(vi.fn());
		expect(panel.scrollTop).toBe(52);
		panel.closest<HTMLElement>('.cdk-overlay-pane')!.style.setProperty('--test-reposition', '1');
		await settle();

		expect(panel.scrollTop).toBe(52);
	});

	it('restores a downward step when the overlay repositions before the scroll event', async () => {
		await page.viewport(400, 300);
		const { host, panel } = await openSelect((host) => {
			host.items.set(range(8));
			host.maxHeight.set(null);
			host.offsetTop.set(60);
		});
		panel.scrollTop = 10;
		await vi.waitFor(() => expect(host.content()?.showScrollUp()).toBe(true));

		host.content()?.scrollDown(vi.fn());
		expect(panel.scrollTop).toBe(18);
		host.popover().updatePosition();
		await settle();

		expect(panel.scrollTop).toBe(18);
	});

	it('keeps the clamped position when options grow before the overlay observer runs', async () => {
		const { host, panel, view } = await openSelect((host) => host.items.set(range(5)));
		panel.scrollTop = panel.scrollHeight - panel.clientHeight;
		await vi.waitFor(() => expect(host.content()?.showScrollDown()).toBe(false));
		const bottom = panel.scrollTop;
		expect(bottom).toBe(50);

		host.content()?.scrollBy(20);
		expect(panel.scrollTop).toBe(bottom);

		host.items.set(range(10));
		view.detectChanges();
		expect(panel.scrollHeight - panel.clientHeight).toBeGreaterThan(bottom + 20);
		panel.closest<HTMLElement>('.cdk-overlay-pane')!.style.setProperty('--test-reposition', '1');
		await settle();

		expect(panel.scrollTop).toBe(bottom);
	});

	it('compensates for the scroll up button only once when it appears', async () => {
		await render(ScrollUpButtonHost);
		await userEvent.setup().click(screen.getByRole('combobox'));
		const panel = await screen.findByTestId('panel');
		await settle();
		const option = screen.getByRole('option', { name: 'Item 5' });
		const top = option.getBoundingClientRect().top;

		panel.scrollTop = 40;
		await settle();

		// The 24px button pushes the options down, so the offset grows by as much to keep them in place.
		expect(panel.scrollTop).toBe(64);
		expect(option.getBoundingClientRect().top).toBe(top - 40);
	});

	it('updates when the panel height changes', async () => {
		const { host } = await openSelect((host) => {
			host.items.set(range(5));
			host.maxHeight.set('200px');
		});
		expect(host.content()?.showScrollDown()).toBe(false);

		host.maxHeight.set('100px');
		await vi.waitFor(() => expect(host.content()?.showScrollDown()).toBe(true));
	});

	it('reveals the selected option when the overlay limits the height of a list that fits in the viewport', async () => {
		await page.viewport(400, 300);
		const { host, panel } = await openSelect((host) => {
			host.items.set(range(8));
			host.value.set(8);
			host.maxHeight.set(null);
			host.offsetTop.set(60);
		});

		const panelRect = panel.getBoundingClientRect();
		const optionRect = screen.getByRole('option', { name: 'Item 8' }).getBoundingClientRect();

		expect(panel.clientHeight).toBeLessThan(240);
		expect(optionRect.top).toBeGreaterThanOrEqual(panelRect.top - 1);
		expect(optionRect.bottom).toBeLessThanOrEqual(panelRect.bottom + 1);
		expect(host.content()?.showScrollUp()).toBe(true);
	});

	it('keeps the scroll position when the overlay repositions', async () => {
		await page.viewport(400, 300);
		const { host, panel } = await openSelect((host) => {
			host.items.set(range(8));
			host.value.set(8);
			host.maxHeight.set(null);
			host.offsetTop.set(60);
		});

		panel.scrollTop = 10;
		await settle();
		host.popover().updatePosition();
		await settle();

		expect(panel.scrollTop).toBe(10);
	});

	it('keeps the scroll position of the user when the panel resizes later', async () => {
		const { host, panel } = await openSelect((host) => {
			host.items.set(range(20));
			host.value.set(20);
		});
		expect(panel.scrollTop).toBeGreaterThan(0);

		panel.scrollTop = 60;
		host.maxHeight.set('150px');
		await vi.waitFor(() => expect(panel.clientHeight).toBe(150));
		await settle();

		expect(panel.scrollTop).toBe(60);
	});

	it('stops observing when the panel closes', async () => {
		const observe = vi.spyOn(ResizeObserver.prototype, 'observe');
		const disconnect = vi.spyOn(ResizeObserver.prototype, 'disconnect');
		const observeMutations = vi.spyOn(MutationObserver.prototype, 'observe');
		const disconnectMutations = vi.spyOn(MutationObserver.prototype, 'disconnect');
		const { user, panel } = await openSelect();

		const observer = observe.mock.contexts[observe.mock.calls.findIndex(([element]) => element === panel)];
		expect(observer).toBeDefined();
		const listObserver =
			observeMutations.mock.contexts[
				observeMutations.mock.calls.findIndex(([target, options]) => target === panel && options?.childList)
			];
		expect(listObserver).toBeDefined();

		await user.keyboard('{Escape}');
		await vi.waitFor(() => {
			expect(disconnect.mock.contexts).toContain(observer);
			expect(disconnectMutations.mock.contexts).toContain(listObserver);
		});
	});
});
