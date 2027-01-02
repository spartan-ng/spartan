import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { BrnPopover, BrnPopoverContent, provideBrnPopoverDefaultOptions } from '@spartan-ng/brain/popover';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnSelect } from './brn-select';
import { BrnSelectContent } from './brn-select-content';
import { BrnSelectItem } from './brn-select-item';
import { BrnSelectList } from './brn-select-list';
import { BrnSelectTrigger } from './brn-select-trigger';
import { BrnSelectValue } from './brn-select-value';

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

interface User {
	id: number;
	name: string;
}

@Component({
	imports: [
		BrnPopover,
		BrnPopoverContent,
		BrnSelect,
		BrnSelectContent,
		BrnSelectItem,
		BrnSelectList,
		BrnSelectTrigger,
		BrnSelectValue,
	],
	providers: [provideBrnPopoverDefaultOptions({ role: null })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover brnSelect [(value)]="value">
			<button brnSelectTrigger><span brnSelectValue placeholder="Pick a user"></span></button>
			<ng-template brnPopoverContent>
				<div brnSelectContent>
					<div brnSelectList>
						@for (user of users; track user.id) {
							<div brnSelectItem [value]="user">{{ user.name }}</div>
						}
					</div>
				</div>
			</ng-template>
		</div>
	`,
})
class ObjectValueSelectHost {
	public readonly users: User[] = [
		{ id: 1, name: 'Hans Mueller' },
		{ id: 2, name: 'Anna Weber' },
	];
	public readonly value = signal<User | undefined>(undefined);
}

describe('BrnSelect with object values and no itemToString', () => {
	afterEach(() => vi.restoreAllMocks());

	it('matches type-ahead against the rendered option text', async () => {
		await render(ObjectValueSelectHost);
		const user = userEvent.setup();

		await user.click(screen.getByRole('combobox'));
		const anna = await screen.findByRole('option', { name: 'Anna Weber' });

		await user.keyboard('a');

		await waitFor(() => expect(anna).toHaveAttribute('data-highlighted'));
	});

	it('matches type-ahead against the rendered option text when label or value is null', async () => {
		await render(ObjectValueSelectHost, {
			componentProperties: {
				users: [
					{ id: 1, name: 'Hans Mueller', value: null },
					{ id: 2, name: 'Anna Weber', value: null },
				] as User[],
			},
		});
		const user = userEvent.setup();

		await user.click(screen.getByRole('combobox'));
		const anna = await screen.findByRole('option', { name: 'Anna Weber' });

		await user.keyboard('a');

		await waitFor(() => expect(anna).toHaveAttribute('data-highlighted'));
	});

	it('warns in dev mode instead of silently rendering the value as JSON', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
		const view = await render(ObjectValueSelectHost);
		const host = view.fixture.componentInstance;

		host.value.set(host.users[0]);
		view.detectChanges();

		expect(warn).toHaveBeenCalledWith(expect.stringContaining('itemToString'), host.users[0]);
	});
});
