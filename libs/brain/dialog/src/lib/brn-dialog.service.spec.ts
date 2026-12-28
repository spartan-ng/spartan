import { Location } from '@angular/common';
import type { SpyLocation } from '@angular/common/testing';
import { ChangeDetectionStrategy, Component, Directive } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnPopover, BrnPopoverContent } from '@spartan-ng/brain/popover';
import { BrnSelectImports } from '@spartan-ng/brain/select';
import { fireEvent, render, screen, waitFor } from '@testing-library/angular';
import { BrnDialogImports } from '../index';
import { provideBrnDialogDefaultOptions } from './brn-dialog-token';
import { BrnDialogService } from './brn-dialog.service';

@Component({
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<p>Dialog content</p>
	`,
})
class DialogContent {}

/** Provides its own dialog defaults, as the helm wrappers do. */
@Directive({
	selector: '[brnTestDialogDefaults]',
	providers: [provideBrnDialogDefaultOptions({ role: 'alertdialog' })],
})
class BrnTestDialogDefaults {}

/** CDK's outside-click dispatcher records the target on `pointerdown` and emits on the following `click`. */
const pointerClick = (target: Element) => {
	fireEvent.pointerDown(target);
	fireEvent.click(target);
};

/** Dispatches Escape from inside the top overlay pane; `handled` marks it as consumed by an inner element first. */
const pressEscape = (handled = false) => {
	const pane = Array.from(document.querySelectorAll<HTMLElement>('.cdk-overlay-pane')).at(-1)!;
	if (handled) pane.addEventListener('keydown', (event) => event.preventDefault(), { once: true });
	const event = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true });
	pane.dispatchEvent(event);
	return event;
};

function backdrops(): HTMLElement[] {
	return Array.from(document.querySelectorAll<HTMLElement>('.cdk-overlay-backdrop'));
}

describe('BrnDialogService', () => {
	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('closes a dialog when its backdrop is clicked', () => {
		const dialog = TestBed.inject(BrnDialogService).open(DialogContent);

		pointerClick(backdrops()[0]);

		expect(dialog.state()).toBe('closed');
	});

	it('closes a dialog on history navigation by default', () => {
		const dialog = TestBed.inject(BrnDialogService).open(DialogContent);

		window.dispatchEvent(new PopStateEvent('popstate'));

		expect(document.querySelector('.cdk-overlay-pane')).toBeNull();
		dialog.forceClose();
	});

	it('keeps a dialog open on history navigation when closeOnNavigation is false', () => {
		const dialog = TestBed.inject(BrnDialogService).open(DialogContent, undefined, undefined, {
			closeOnNavigation: false,
		});

		window.dispatchEvent(new PopStateEvent('popstate'));

		expect(document.querySelector('.cdk-overlay-pane')).not.toBeNull();
		expect(dialog.state()).toBe('open');
	});

	it('uses the default when closeOnNavigation is passed as undefined', () => {
		TestBed.inject(BrnDialogService).open(DialogContent, undefined, undefined, { closeOnNavigation: undefined });

		window.dispatchEvent(new PopStateEvent('popstate'));

		expect(document.querySelector('.cdk-overlay-pane')).toBeNull();
	});

	it.each([
		{ appValue: undefined, binding: '', open: false },
		{ appValue: false, binding: '', open: true },
		{ appValue: false, binding: '[closeOnNavigation]="true"', open: false },
	])(
		'resolves closeOnNavigation below local defaults (app: $appValue, binding: "$binding")',
		async ({ appValue, binding, open }) => {
			await render(
				`
				<brn-dialog brnTestDialogDefaults state="open" ${binding}>
					<p *brnDialogContent>Dialog content</p>
				</brn-dialog>
			`,
				{
					imports: [BrnDialogImports, BrnTestDialogDefaults],
					providers: appValue === undefined ? [] : [provideBrnDialogDefaultOptions({ closeOnNavigation: appValue })],
				},
			);
			await screen.findByRole('alertdialog');

			// `render` replaces Location with a spy, which does not listen to the window.
			(TestBed.inject(Location) as SpyLocation).simulateUrlPop('/');

			expect(document.querySelector('.cdk-overlay-pane') !== null).toBe(open);
		},
	);

	it('closes only the top dialog when the backdrop of a stacked dialog is clicked', () => {
		const service = TestBed.inject(BrnDialogService);
		const below = service.open(DialogContent);
		const above = service.open(DialogContent);

		pointerClick(backdrops()[1]);

		expect(above.state()).toBe('closed');
		expect(below.state()).toBe('open');
	});

	it.each([false, true])(
		'keeps the lower dialog open after clicking the top backdrop (select open: %s)',
		async (openSelect) => {
			await render(
				`
				<brn-dialog>
					<button brnDialogTrigger>Open lower dialog</button>
					<div *brnDialogContent>
						<h3 brnDialogTitle>Lower dialog</h3>
						<brn-dialog>
							<button brnDialogTrigger>Open top dialog</button>
							<div *brnDialogContent>
								<h3 brnDialogTitle>Top dialog</h3>
								<div brnSelect brnPopover>
									<button brnSelectTrigger><span brnSelectValue placeholder="Pick a fruit"></span></button>
									<div *brnPopoverContent brnSelectContent>
										<div brnSelectList>
											<div brnSelectItem value="apple">Apple</div>
										</div>
									</div>
								</div>
							</div>
						</brn-dialog>
					</div>
				</brn-dialog>
			`,
				{ imports: [BrnDialogImports, BrnSelectImports, BrnPopover, BrnPopoverContent] },
			);

			pointerClick(screen.getByRole('button', { name: 'Open lower dialog' }));
			pointerClick(screen.getByRole('button', { name: 'Open top dialog' }));
			const lowerTitle = screen.getByText('Lower dialog');
			const topTitle = screen.getByText('Top dialog');
			if (openSelect) {
				pointerClick(screen.getByRole('combobox'));
				expect(screen.getByRole('listbox')).toBeInTheDocument();
			}

			pointerClick(backdrops()[1]);

			await waitFor(() => expect(topTitle).not.toBeInTheDocument());
			expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
			expect(lowerTitle).toBeInTheDocument();
		},
	);

	it('closes a dialog on Escape and marks the event as handled', () => {
		const dialog = TestBed.inject(BrnDialogService).open(DialogContent);

		const event = pressEscape();

		expect(dialog.state()).toBe('closed');
		expect(event.defaultPrevented).toBe(true);
	});

	it('stays open on an Escape that was already handled inside it', () => {
		const dialog = TestBed.inject(BrnDialogService).open(DialogContent);

		pressEscape(true);

		expect(dialog.state()).toBe('open');
	});
});
