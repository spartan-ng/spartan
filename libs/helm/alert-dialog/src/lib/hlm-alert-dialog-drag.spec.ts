import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import type { BrnDialogDragBoundary } from '@spartan-ng/brain/dialog';
import { render, waitFor } from '@testing-library/angular';
import { HlmAlertDialog } from './hlm-alert-dialog';
import { HlmAlertDialogContent } from './hlm-alert-dialog-content';
import { HlmAlertDialogDrag } from './hlm-alert-dialog-drag';
import { HlmAlertDialogDragHandle } from './hlm-alert-dialog-drag-handle';
import { HlmAlertDialogHeader } from './hlm-alert-dialog-header';
import { HlmAlertDialogMoveButton } from './hlm-alert-dialog-move-button';
import { HlmAlertDialogPortal } from './hlm-alert-dialog-portal';
import { HlmAlertDialogTitle } from './hlm-alert-dialog-title';

@Component({
	imports: [
		HlmAlertDialog,
		HlmAlertDialogContent,
		HlmAlertDialogPortal,
		HlmAlertDialogHeader,
		HlmAlertDialogTitle,
		HlmAlertDialogDrag,
		HlmAlertDialogDragHandle,
		HlmAlertDialogMoveButton,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-alert-dialog state="open">
			<hlm-alert-dialog-content
				*hlmAlertDialogPortal="let ctx"
				hlmAlertDialogDrag
				[hlmAlertDialogDragDisabled]="disabled()"
				[boundary]="boundary()"
				(moved)="moves.push($event)"
				style="display: block; width: 240px; height: 120px"
			>
				<hlm-alert-dialog-header hlmAlertDialogDragHandle data-testid="handle">
					<h2 hlmAlertDialogTitle>Delete?</h2>
				</hlm-alert-dialog-header>
				<button hlmAlertDialogMoveButton data-testid="move">Move</button>
			</hlm-alert-dialog-content>
		</hlm-alert-dialog>
	`,
})
class DraggableAlertDialogHost {
	public readonly dialog = viewChild.required(HlmAlertDialog);
	public readonly disabled = signal(false);
	public readonly boundary = signal<BrnDialogDragBoundary>('viewport');
	public readonly moves: { x: number; y: number }[] = [];
}

@Component({
	imports: [
		HlmAlertDialog,
		HlmAlertDialogContent,
		HlmAlertDialogPortal,
		HlmAlertDialogHeader,
		HlmAlertDialogTitle,
		HlmAlertDialogDragHandle,
		HlmAlertDialogMoveButton,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-alert-dialog state="open">
			<hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
				<hlm-alert-dialog-header hlmAlertDialogDragHandle data-testid="handle">
					<h2 hlmAlertDialogTitle>Delete?</h2>
				</hlm-alert-dialog-header>
				<button hlmAlertDialogMoveButton data-testid="move">Move</button>
			</hlm-alert-dialog-content>
		</hlm-alert-dialog>
	`,
})
class AlertDialogWithoutDragHost {}

@Component({
	imports: [
		HlmAlertDialog,
		HlmAlertDialogContent,
		HlmAlertDialogPortal,
		HlmAlertDialogHeader,
		HlmAlertDialogTitle,
		HlmAlertDialogDrag,
		HlmAlertDialogDragHandle,
		HlmAlertDialogMoveButton,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-alert-dialog state="open">
			<hlm-alert-dialog-content
				*hlmAlertDialogPortal="let ctx"
				hlmAlertDialogDrag
				(moved)="outerMoves.push($event)"
				style="display: block; width: 300px; height: 160px"
			>
				<hlm-alert-dialog-header hlmAlertDialogDragHandle data-testid="outer-handle">
					<h2 hlmAlertDialogTitle>Outer</h2>
				</hlm-alert-dialog-header>
				<hlm-alert-dialog [state]="innerState()">
					<hlm-alert-dialog-content *hlmAlertDialogPortal="let inner" style="display: block; width: 200px">
						<hlm-alert-dialog-header hlmAlertDialogDragHandle data-testid="inner-handle">
							<h2 hlmAlertDialogTitle>Inner</h2>
						</hlm-alert-dialog-header>
						<button hlmAlertDialogMoveButton data-testid="inner-move">Move</button>
					</hlm-alert-dialog-content>
				</hlm-alert-dialog>
			</hlm-alert-dialog-content>
		</hlm-alert-dialog>
	`,
})
class PlainAlertDialogInsideDraggableHost {
	public readonly innerState = signal<'open' | 'closed'>('closed');
	public readonly outerMoves: { x: number; y: number }[] = [];
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

const handle = () => document.querySelector<HTMLElement>('[data-testid="handle"]')!;
const pane = () => handle().closest<HTMLElement>('.cdk-overlay-pane')!;

function drag(element: HTMLElement, dx: number, dy: number): void {
	const rect = element.getBoundingClientRect();
	const init = (x: number, y: number, buttons: number): MouseEventInit => ({
		bubbles: true,
		cancelable: true,
		clientX: x,
		clientY: y,
		button: 0,
		buttons,
		detail: 1,
		view: window,
	});
	const x = rect.left + 5;
	const y = rect.top + 5;
	element.dispatchEvent(new MouseEvent('mousedown', init(x, y, 1)));
	for (let step = 1; step <= 4; step++) {
		document.dispatchEvent(new MouseEvent('mousemove', init(x + (dx * step) / 4, y + (dy * step) / 4, 1)));
	}
	document.dispatchEvent(new MouseEvent('mouseup', init(x + dx, y + dy, 0)));
}

async function open() {
	const view = await render(DraggableAlertDialogHost);
	await waitFor(() => expect(handle()).toBeTruthy());
	for (let i = 0; i < 3; i++) await nextFrame();
	return view;
}

describe('HlmAlertDialogDrag', () => {
	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('moves an alert dialog by its header and emits moved', async () => {
		const { fixture } = await open();
		const before = pane().getBoundingClientRect();

		drag(handle(), 20, 16);
		await nextFrame();

		const after = pane().getBoundingClientRect();
		expect(after.left - before.left).toBeCloseTo(20, 0);
		expect(after.top - before.top).toBeCloseTo(16, 0);
		expect(fixture.componentInstance.moves).toEqual([{ x: 20, y: 16 }]);
	});

	it('starts centred again when the dialog is reopened while it is closing', async () => {
		const { fixture } = await open();
		const centred = pane().getBoundingClientRect();
		drag(handle(), 20, 16);
		await nextFrame();
		expect(pane().getBoundingClientRect().left - centred.left).toBeCloseTo(20, 0);

		const dialog = fixture.componentInstance.dialog();
		dialog.close();
		dialog.open();
		fixture.detectChanges();
		await nextFrame();

		expect(pane().getBoundingClientRect().left).toBeCloseTo(centred.left, 0);
		expect(pane().getBoundingClientRect().top).toBeCloseTo(centred.top, 0);
		expect(fixture.componentInstance.moves).toEqual([{ x: 20, y: 16 }]);
	});

	it('keeps the header slot and gives the handle the move cursor', async () => {
		await open();

		expect(handle().getAttribute('data-slot')).toBe('alert-dialog-header');
		expect(handle().classList).toContain('cursor-move');
		expect(handle().classList).toContain('select-none');
		expect(handle().classList).toContain('touch-none');
		expect(handle().hasAttribute('data-disabled')).toBe(false);
	});

	it('styles the content while it moves', async () => {
		await open();
		const content = document.querySelector('hlm-alert-dialog-content')!;
		expect(content.classList).toContain('data-moving:cursor-move');
		expect(content.classList).toContain('data-moving:select-none');
	});

	it('does not move while hlmAlertDialogDragDisabled is set, and styles the handle while it cannot', async () => {
		const { fixture } = await open();
		fixture.componentInstance.disabled.set(true);
		fixture.detectChanges();
		const before = pane().getBoundingClientRect();

		drag(handle(), 20, 16);
		await nextFrame();

		expect(pane().getBoundingClientRect().left).toBe(before.left);
		expect(fixture.componentInstance.moves).toEqual([]);
		// The handle drops the move cursor, touch-none and select-none while moving is off.
		expect(handle().hasAttribute('data-disabled')).toBe(true);
		expect(handle().classList).toContain('data-disabled:cursor-auto');
		expect(handle().classList).toContain('data-disabled:touch-auto');
		expect(handle().classList).toContain('data-disabled:select-auto');
	});

	it('stays inside the boundary input', async () => {
		const area = document.createElement('div');
		area.style.cssText = 'position:fixed;left:10px;top:20px;width:150px;height:80px';
		document.body.appendChild(area);
		const { fixture } = await open();

		fixture.componentInstance.boundary.set(area);
		fixture.detectChanges();

		await waitFor(() => {
			expect(pane().getBoundingClientRect().left).toBeCloseTo(10, 0);
			expect(pane().getBoundingClientRect().top).toBeCloseTo(20, 0);
		});
		area.remove();
	});

	it('marks the handle and the move button disabled without hlmAlertDialogDrag', async () => {
		await render(AlertDialogWithoutDragHost);
		await waitFor(() => expect(handle()).toBeTruthy());

		expect(handle().hasAttribute('data-disabled')).toBe(true);
		expect(document.querySelector('[data-testid="move"]')!.getAttribute('aria-disabled')).toBe('true');
	});

	it('leaves the handle and the move button of an inner alert dialog without hlmAlertDialogDrag to their own dialog', async () => {
		const byTestId = (id: string) => document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
		const { fixture } = await render(PlainAlertDialogInsideDraggableHost);
		await waitFor(() => expect(byTestId('outer-handle')).toBeTruthy());
		for (let i = 0; i < 3; i++) await nextFrame();
		const outerPane = byTestId('outer-handle').closest<HTMLElement>('.cdk-overlay-pane')!;
		drag(byTestId('outer-handle'), 20, 16);
		await nextFrame();
		const moved = outerPane.getBoundingClientRect();

		fixture.componentInstance.innerState.set('open');
		fixture.detectChanges();
		await waitFor(() => expect(byTestId('inner-handle')).toBeTruthy());

		expect(byTestId('inner-move').getAttribute('aria-disabled')).toBe('true');
		expect(byTestId('inner-handle').hasAttribute('data-disabled')).toBe(true);
		byTestId('inner-move').dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }),
		);
		byTestId('inner-handle').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 }));
		await nextFrame();

		expect(outerPane.getBoundingClientRect().left).toBe(moved.left);
		expect(fixture.componentInstance.outerMoves).toEqual([{ x: 20, y: 16 }]);
	});

	it('moves with the arrow keys on hlmAlertDialogMoveButton and centres with Home', async () => {
		await open();
		const button = document.querySelector<HTMLButtonElement>('[data-testid="move"]')!;
		const centred = pane().getBoundingClientRect();

		button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
		expect(pane().getBoundingClientRect().top - centred.top).toBeCloseTo(10, 0);
		button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
		expect(pane().getBoundingClientRect().top).toBeCloseTo(centred.top, 0);
	});
});
