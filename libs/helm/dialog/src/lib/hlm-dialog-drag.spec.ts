import { ChangeDetectionStrategy, Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, waitFor } from '@testing-library/angular';
import { HlmDialog } from './hlm-dialog';
import { HlmDialogContent } from './hlm-dialog-content';
import { HlmDialogDrag } from './hlm-dialog-drag';
import { HlmDialogDragHandle } from './hlm-dialog-drag-handle';
import { HlmDialogHeader } from './hlm-dialog-header';
import { HlmDialogPortal } from './hlm-dialog-portal';
import { HlmDialogTitle } from './hlm-dialog-title';
import { HlmDialogService } from './hlm-dialog.service';

@Component({
	imports: [
		HlmDialog,
		HlmDialogContent,
		HlmDialogPortal,
		HlmDialogHeader,
		HlmDialogTitle,
		HlmDialogDrag,
		HlmDialogDragHandle,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog state="open">
			<hlm-dialog-content *hlmDialogPortal="let ctx" hlmDialogDrag (moved)="moves.push($event)" style="width: 240px">
				<hlm-dialog-header hlmDialogDragHandle data-testid="handle">
					<h3 hlmDialogTitle>Edit profile</h3>
				</hlm-dialog-header>
				<input data-testid="field" />
			</hlm-dialog-content>
		</hlm-dialog>
	`,
})
class DraggableDialogHost {
	public readonly moves: { x: number; y: number }[] = [];
}

@Component({
	imports: [
		HlmDialog,
		HlmDialogContent,
		HlmDialogPortal,
		HlmDialogHeader,
		HlmDialogTitle,
		HlmDialogDrag,
		HlmDialogDragHandle,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog state="open">
			<hlm-dialog-content
				*hlmDialogPortal="let ctx"
				hlmDialogDrag
				showMoveButton
				moveLabel="Verschieben"
				style="width: 240px"
			>
				<hlm-dialog-header hlmDialogDragHandle data-testid="handle">
					<h3 hlmDialogTitle>Edit profile</h3>
				</hlm-dialog-header>
				<input data-testid="field" />
			</hlm-dialog-content>
		</hlm-dialog>
	`,
})
class MoveButtonDialogHost {}

@Component({
	imports: [HlmDialog, HlmDialogContent, HlmDialogPortal, HlmDialogHeader, HlmDialogTitle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog state="open">
			<hlm-dialog-content *hlmDialogPortal="let ctx" showMoveButton style="width: 240px">
				<hlm-dialog-header data-testid="handle"><h3 hlmDialogTitle>Plain</h3></hlm-dialog-header>
			</hlm-dialog-content>
		</hlm-dialog>
	`,
})
class PlainDialogHost {}

@Component({
	imports: [HlmDialogHeader, HlmDialogTitle, HlmDialogDragHandle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [HlmDialogDrag],
	template: `
		<hlm-dialog-header hlmDialogDragHandle data-testid="handle">
			<h3 hlmDialogTitle>From the service</h3>
		</hlm-dialog-header>
	`,
})
class DraggableServiceContent {}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

function handle(): HTMLElement {
	return document.querySelector<HTMLElement>('[data-testid="handle"]')!;
}

function pane(): HTMLElement {
	return handle().closest<HTMLElement>('.cdk-overlay-pane')!;
}

function drag(element: HTMLElement, dx: number, dy: number): void {
	const rect = element.getBoundingClientRect();
	const x = rect.left + 5;
	const y = rect.top + 5;
	const init = (cx: number, cy: number, buttons: number): MouseEventInit => ({
		bubbles: true,
		cancelable: true,
		clientX: cx,
		clientY: cy,
		button: 0,
		buttons,
		detail: 1,
		view: window,
	});
	element.dispatchEvent(new MouseEvent('mousedown', init(x, y, 1)));
	for (let step = 1; step <= 4; step++) {
		document.dispatchEvent(new MouseEvent('mousemove', init(x + (dx * step) / 4, y + (dy * step) / 4, 1)));
	}
	document.dispatchEvent(new MouseEvent('mouseup', init(x + dx, y + dy, 0)));
}

async function settle(): Promise<void> {
	await waitFor(() => expect(handle()).toBeTruthy());
	for (let i = 0; i < 3; i++) await nextFrame();
}

describe('HlmDialogDrag', () => {
	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('moves an hlm-dialog by its header and emits moved', async () => {
		const { fixture } = await render(DraggableDialogHost);
		await settle();
		const before = pane().getBoundingClientRect();

		drag(handle(), 20, 15);
		await nextFrame();

		const after = pane().getBoundingClientRect();
		expect(after.left - before.left).toBeCloseTo(20, 0);
		expect(after.top - before.top).toBeCloseTo(15, 0);
		expect(fixture.componentInstance.moves).toEqual([{ x: 20, y: 15 }]);
	});

	it('marks the handle with its slot and the move cursor, and keeps the header slot', async () => {
		await render(DraggableDialogHost);
		await settle();

		expect(handle().getAttribute('data-slot')).toBe('dialog-drag-handle');
		expect(handle().classList).toContain('cursor-move');
		expect(handle().classList).toContain('select-none');
		expect(handle().classList).toContain('touch-none');
		expect(handle().classList).toContain('spartan-dialog-header');
	});

	it('leaves a dialog without the directives where the overlay put it', async () => {
		await render(PlainDialogHost);
		await settle();
		const before = pane().getBoundingClientRect();

		drag(handle(), 20, 15);
		await nextFrame();

		expect(pane().getBoundingClientRect().left).toBe(before.left);
		expect(pane().style.transform).toBe('');
	});

	it('moves a dialog opened through HlmDialogService', async () => {
		await render('', {});
		const ref = TestBed.inject(HlmDialogService).open(DraggableServiceContent);
		await settle();
		const before = pane().getBoundingClientRect();

		drag(handle(), -20, 10);
		await nextFrame();

		expect(pane().getBoundingClientRect().left - before.left).toBeCloseTo(-20, 0);
		ref.forceClose();
	});

	it('still focuses the first field and closes on Escape after a move', async () => {
		await render(DraggableDialogHost);
		await settle();
		const field = document.querySelector<HTMLInputElement>('[data-testid="field"]')!;
		await waitFor(() => expect(document.activeElement).toBe(field));

		drag(handle(), 20, 15);
		await nextFrame();
		expect(document.activeElement).toBe(field);

		field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await waitFor(() => expect(document.querySelector('hlm-dialog-content')).toBeNull());
	});

	it('renders no move button by default', async () => {
		await render(DraggableDialogHost);
		await settle();
		expect(document.querySelector('[data-slot="dialog-move"]')).toBeNull();
	});

	it('renders no move button without hlmDialogDrag', async () => {
		await render(PlainDialogHost);
		await settle();
		expect(document.querySelector('[data-slot="dialog-move"]')).toBeNull();
	});

	it('renders a labelled and described move button after the content that moves the dialog with the keys', async () => {
		await render(MoveButtonDialogHost);
		await settle();
		const button = document.querySelector<HTMLButtonElement>('[data-slot="dialog-move"]')!;
		const field = document.querySelector<HTMLInputElement>('[data-testid="field"]')!;

		expect(button.textContent?.trim()).toBe('Verschieben');
		const description = document.getElementById(button.getAttribute('aria-describedby')!);
		expect(description?.textContent).toBe('Use the arrow keys to move the dialog. Home centres it.');
		expect(field.compareDocumentPosition(button) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
		await waitFor(() => expect(document.activeElement).toBe(field));

		const centred = pane().getBoundingClientRect();
		button.focus();
		// Without the theme the hidden description is laid out and fills the width, so move vertically.
		button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
		expect(pane().getBoundingClientRect().top - centred.top).toBeCloseTo(10, 0);
		button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
		expect(pane().getBoundingClientRect().top).toBeCloseTo(centred.top, 0);
	});
});
