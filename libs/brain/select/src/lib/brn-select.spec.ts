import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { BrnPopover, BrnPopoverContent, provideBrnPopoverDefaultOptions } from '@spartan-ng/brain/popover';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { page } from '@vitest/browser/context';
import { BrnSelect } from './brn-select';
import { BrnSelectContent } from './brn-select-content';
import { BrnSelectItem } from './brn-select-item';
import { BrnSelectList } from './brn-select-list';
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
					[style.max-height]="maxHeight()"
				>
					<div brnSelectList>
						@for (item of items(); track item) {
							<div brnSelectItem style="height: 30px" [value]="item">Item {{ item }}</div>
						}
					</div>
				</div>
			</ng-template>
		</div>
	`,
})
class ScrollableSelectHost {
	public readonly value = signal<number | null>(null);
	public readonly offsetTop = signal(0);
	public readonly maxHeight = signal<string | null>('100px');
	public readonly items = signal(range(2));
	public readonly content = viewChild(BrnSelectContent);
	public readonly popover = viewChild.required(BrnPopover);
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
		const { user, panel } = await openSelect();

		const observer = observe.mock.contexts[observe.mock.calls.findIndex(([element]) => element === panel)];
		expect(observer).toBeDefined();

		await user.keyboard('{Escape}');
		await vi.waitFor(() => expect(disconnect.mock.contexts).toContain(observer));
	});
});
