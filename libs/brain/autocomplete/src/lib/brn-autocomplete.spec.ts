import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { BrnPopover, BrnPopoverContent, provideBrnPopoverDefaultOptions } from '@spartan-ng/brain/popover';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { BrnAutocomplete } from './brn-autocomplete';
import { BrnAutocompleteContent } from './brn-autocomplete-content';
import { BrnAutocompleteInput } from './brn-autocomplete-input';
import { BrnAutocompleteItem } from './brn-autocomplete-item';
import { BrnAutocompleteList } from './brn-autocomplete-list';

@Component({
	imports: [
		BrnPopover,
		BrnPopoverContent,
		BrnAutocomplete,
		BrnAutocompleteContent,
		BrnAutocompleteItem,
		BrnAutocompleteList,
		BrnAutocompleteInput,
	],
	providers: [provideBrnPopoverDefaultOptions({ role: null })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnPopover brnAutocomplete [disabled]="disabled()" [value]="value()" (valueChange)="onChange($event)">
			<input brnAutocompleteInput aria-label="Fruit" />
			<ng-template brnPopoverContent>
				<div brnAutocompleteContent>
					<div brnAutocompleteList>
						<div brnAutocompleteItem value="apple">Apple</div>
						<div brnAutocompleteItem value="orange">Orange</div>
					</div>
				</div>
			</ng-template>
		</div>
	`,
})
class AutocompleteHost {
	public readonly disabled = signal(false);
	public readonly value = signal('apple');
	public readonly autocomplete = viewChild.required(BrnAutocomplete);
	public readonly onChange = vi.fn((value: string) => this.value.set(value));
}

describe('BrnAutocomplete disabled while open', () => {
	it.each(['input', 'form control'])('ignores option clicks after disabling through its %s', async (source) => {
		const view = await render(AutocompleteHost);
		const host = view.fixture.componentInstance;
		const user = userEvent.setup();
		const trigger = screen.getByRole('combobox');

		await user.click(trigger);
		await user.keyboard('{ArrowDown}');
		const orange = await screen.findByRole('option', { name: 'Orange' });

		if (source === 'input') {
			host.disabled.set(true);
		} else {
			host.autocomplete().setDisabledState(true);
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

@Component({
	imports: [
		BrnPopover,
		BrnPopoverContent,
		BrnAutocomplete,
		BrnAutocompleteContent,
		BrnAutocompleteItem,
		BrnAutocompleteList,
		BrnAutocompleteInput,
	],
	providers: [provideBrnPopoverDefaultOptions({ role: null })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<form (submit)="onSubmit($event)">
			<div brnPopover brnAutocomplete>
				<input brnAutocompleteInput aria-label="Fruit" />
				<ng-template brnPopoverContent>
					<div brnAutocompleteContent>
						<div brnAutocompleteList>
							<div brnAutocompleteItem value="apple">Apple</div>
							<div brnAutocompleteItem value="orange">Orange</div>
						</div>
					</div>
				</ng-template>
			</div>
			<button type="submit">Save</button>
		</form>
	`,
})
class AutocompleteFormHost {
	public readonly onSubmit = vi.fn((event: Event) => event.preventDefault());
}

describe('BrnAutocompleteInput Enter inside a form', () => {
	it('submits the form when the popup is closed', async () => {
		const view = await render(AutocompleteFormHost);
		const host = view.fixture.componentInstance;
		const user = userEvent.setup();
		const input = screen.getByRole('combobox');

		await user.click(input);
		expect(input).toHaveAttribute('aria-expanded', 'false');
		await user.keyboard('{Enter}');

		expect(host.onSubmit).toHaveBeenCalledTimes(1);
	});

	it('does not submit the form when the popup is open', async () => {
		const view = await render(AutocompleteFormHost);
		const host = view.fixture.componentInstance;
		const user = userEvent.setup();
		const input = screen.getByRole('combobox');

		await user.click(input);
		await user.keyboard('{ArrowDown}');
		await screen.findByRole('option', { name: 'Apple' });
		expect(input).toHaveAttribute('aria-expanded', 'true');
		await user.keyboard('{Enter}');

		expect(host.onSubmit).not.toHaveBeenCalled();
		await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'false'));

		await user.keyboard('{Enter}');

		expect(host.onSubmit).toHaveBeenCalledTimes(1);
	});

	it('closes the popup without submitting when no item is active', async () => {
		const view = await render(AutocompleteFormHost);
		const host = view.fixture.componentInstance;
		const user = userEvent.setup();
		const input = screen.getByRole('combobox');

		await user.type(input, 'kiwi');
		await screen.findByRole('option', { name: 'Apple' });
		expect(input).toHaveAttribute('aria-expanded', 'true');
		expect(input).not.toHaveAttribute('aria-activedescendant');
		await user.keyboard('{Enter}');

		await waitFor(() => expect(input).toHaveAttribute('aria-expanded', 'false'));
		expect(host.onSubmit).not.toHaveBeenCalled();
		expect(input).toHaveValue('kiwi');

		await user.keyboard('{Enter}');

		expect(host.onSubmit).toHaveBeenCalledTimes(1);
	});

	it.each([
		['isComposing', { isComposing: true }],
		['keyCode 229', { keyCode: 229 }],
	])('does not select the active item when Enter confirms an IME composition (%s)', async (_, init) => {
		const view = await render(AutocompleteFormHost);
		const user = userEvent.setup();
		const input = screen.getByRole('combobox');

		await user.type(input, 'a');
		await user.hover(await screen.findByRole('option', { name: 'Apple' }));
		await waitFor(() => expect(input).toHaveAttribute('aria-activedescendant'));

		const event = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, ...init });
		input.dispatchEvent(event);
		await view.fixture.whenStable();

		expect(event.defaultPrevented).toBe(false);
		expect(input).toHaveAttribute('aria-expanded', 'true');
		expect(input).toHaveValue('a');
	});
});
