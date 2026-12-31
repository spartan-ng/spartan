import { ChangeDetectionStrategy, Component, inject, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { BrnDialogDrag, type BrnDialogDragBoundary, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { render, waitFor } from '@testing-library/angular';
import { HlmDialog } from './hlm-dialog';
import { HlmDialogContent } from './hlm-dialog-content';
import { HlmDialogDrag } from './hlm-dialog-drag';
import { HlmDialogDragHandle } from './hlm-dialog-drag-handle';
import { HlmDialogHeader } from './hlm-dialog-header';
import { HlmDialogMoveButton } from './hlm-dialog-move-button';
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
			<hlm-dialog-content
				*hlmDialogPortal="let ctx"
				hlmDialogDrag
				#drag="brnDialogDrag"
				[hlmDialogDragDisabled]="disabled()"
				(moved)="moves.push($event)"
				style="width: 240px"
			>
				<hlm-dialog-header hlmDialogDragHandle data-testid="handle">
					<h3 hlmDialogTitle>Edit profile</h3>
				</hlm-dialog-header>
				<input data-testid="field" />
				<button data-testid="reset" (click)="drag.reset()">Reset</button>
			</hlm-dialog-content>
		</hlm-dialog>
	`,
})
class DraggableDialogHost {
	public readonly dialog = viewChild.required(HlmDialog);
	public readonly disabled = signal(false);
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
		HlmDialogMoveButton,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog state="open">
			<hlm-dialog-content
				*hlmDialogPortal="let ctx"
				hlmDialogDrag
				[hlmDialogDragDisabled]="disabled()"
				style="width: 240px"
			>
				<hlm-dialog-header hlmDialogDragHandle data-testid="handle">
					<h3 hlmDialogTitle>Edit profile</h3>
				</hlm-dialog-header>
				<input data-testid="field" />
				<button hlmDialogMoveButton aria-describedby="move-hint" data-testid="move">Verschieben</button>
				<span id="move-hint">Arrow keys move the dialog.</span>
			</hlm-dialog-content>
		</hlm-dialog>
	`,
})
class MoveButtonDialogHost {
	public readonly disabled = signal(false);
}

@Component({
	imports: [HlmDialog, HlmDialogContent, HlmDialogPortal, HlmDialogHeader, HlmDialogTitle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog state="open">
			<hlm-dialog-content *hlmDialogPortal="let ctx" style="width: 240px">
				<hlm-dialog-header data-testid="handle"><h3 hlmDialogTitle>Plain</h3></hlm-dialog-header>
			</hlm-dialog-content>
		</hlm-dialog>
	`,
})
class PlainDialogHost {}

@Component({
	imports: [HlmDialogHeader, HlmDialogTitle, HlmDialogDragHandle, HlmDialogMoveButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [HlmDialogDrag],
	host: { 'data-testid': 'service-content', style: 'display: block' },
	template: `
		<hlm-dialog-header hlmDialogDragHandle data-testid="handle">
			<h3 hlmDialogTitle>From the service</h3>
		</hlm-dialog-header>
		<input data-testid="field" />
		<button hlmDialogMoveButton data-testid="move">Move</button>
		<button data-testid="reset" (click)="_drag.reset()">Reset</button>
	`,
})
class DraggableServiceContent {
	protected readonly _drag = inject(BrnDialogDrag);
}

/** A service dialog that sets the drag's inputs: the directive sits on an element of its template. */
@Component({
	imports: [HlmDialogHeader, HlmDialogTitle, HlmDialogDrag, HlmDialogDragHandle, HlmDialogMoveButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div
			hlmDialogDrag
			#drag="brnDialogDrag"
			[boundary]="_context.boundary"
			[keyboardStep]="_context.step"
			[hlmDialogDragDisabled]="_context.disabled"
		>
			<hlm-dialog-header hlmDialogDragHandle data-testid="handle">
				<h3 hlmDialogTitle>With inputs</h3>
			</hlm-dialog-header>
			<button hlmDialogMoveButton data-testid="move">Move</button>
			<button data-testid="reset-view-child" (click)="_drag().reset()">Reset</button>
			<button data-testid="reset-template" (click)="drag.reset()">Reset</button>
		</div>
	`,
})
class ServiceContentWithInputs {
	protected readonly _context = injectBrnDialogContext<{
		boundary: BrnDialogDragBoundary;
		step: number;
		disabled: boolean;
	}>();
	protected readonly _drag = viewChild.required(BrnDialogDrag);
}

@Component({
	imports: [HlmDialogHeader, HlmDialogTitle, HlmDialogDragHandle, HlmDialogMoveButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog-header hlmDialogDragHandle data-testid="handle">
			<h3 hlmDialogTitle>Opened by the service</h3>
		</hlm-dialog-header>
		<input data-testid="field" />
		<button hlmDialogMoveButton data-testid="move">Move</button>
	`,
})
class ServiceContentWithHandle {}

@Component({
	imports: [
		HlmDialog,
		HlmDialogContent,
		HlmDialogPortal,
		HlmDialogHeader,
		HlmDialogTitle,
		HlmDialogDrag,
		HlmDialogDragHandle,
		HlmDialogMoveButton,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog state="open">
			<hlm-dialog-content
				*hlmDialogPortal="let ctx"
				hlmDialogDrag
				(moved)="outerMoves.push($event)"
				style="width: 300px"
			>
				<hlm-dialog-header hlmDialogDragHandle data-testid="outer-handle">
					<h3 hlmDialogTitle>Outer</h3>
				</hlm-dialog-header>
				<button data-testid="open-service" (click)="openService()">Open through the service</button>
				<hlm-dialog [state]="innerState()">
					<hlm-dialog-content *hlmDialogPortal="let inner" style="width: 200px">
						<hlm-dialog-header hlmDialogDragHandle data-testid="inner-handle">
							<h3 hlmDialogTitle>Inner</h3>
						</hlm-dialog-header>
						<button hlmDialogMoveButton data-testid="inner-move">Move</button>
					</hlm-dialog-content>
				</hlm-dialog>
			</hlm-dialog-content>
		</hlm-dialog>
	`,
})
class PlainDialogInsideDraggableHost {
	private readonly _service = inject(HlmDialogService);
	public readonly innerState = signal<'open' | 'closed'>('closed');
	public readonly outerMoves: { x: number; y: number }[] = [];
	public openService(): void {
		this._service.open(ServiceContentWithHandle);
	}
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

function byTestId(id: string): HTMLElement {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
}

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

	it('starts centred again when the dialog is reopened while it is closing', async () => {
		const { fixture } = await render(DraggableDialogHost);
		await settle();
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
		await render(DraggableDialogHost);
		await settle();

		expect(handle().getAttribute('data-slot')).toBe('dialog-header');
		expect(handle().classList).toContain('cursor-move');
		expect(handle().classList).toContain('select-none');
		expect(handle().classList).toContain('touch-none');
		expect(handle().hasAttribute('data-disabled')).toBe(false);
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

	it('moves a dialog opened through HlmDialogService by its header and by the move button of its component', async () => {
		await render('', {});
		const ref = TestBed.inject(HlmDialogService).open(DraggableServiceContent);
		await settle();
		const centred = pane().getBoundingClientRect();

		drag(handle(), -20, 10);
		await nextFrame();
		expect(pane().getBoundingClientRect().left - centred.left).toBeCloseTo(-20, 0);

		const button = document.querySelector<HTMLButtonElement>('[data-testid="move"]')!;
		button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
		expect(pane().getBoundingClientRect().left).toBeCloseTo(centred.left, 0);
		button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
		expect(pane().getBoundingClientRect().top - centred.top).toBeCloseTo(10, 0);
		ref.forceClose();
	});

	it('reaches reset() through #drag="brnDialogDrag" on the element with hlmDialogDrag', async () => {
		await render(DraggableDialogHost);
		await settle();
		const centred = pane().getBoundingClientRect();
		drag(handle(), 20, 15);
		await nextFrame();
		expect(pane().getBoundingClientRect().left - centred.left).toBeCloseTo(20, 0);

		document.querySelector<HTMLButtonElement>('[data-testid="reset"]')!.click();

		expect(pane().getBoundingClientRect().left).toBeCloseTo(centred.left, 0);
		expect(pane().getBoundingClientRect().top).toBeCloseTo(centred.top, 0);
	});

	it('reaches reset() through inject(BrnDialogDrag) in a component opened through the service', async () => {
		await render('', {});
		const ref = TestBed.inject(HlmDialogService).open(DraggableServiceContent);
		await settle();
		const centred = pane().getBoundingClientRect();
		drag(handle(), 20, 15);
		await nextFrame();
		expect(pane().getBoundingClientRect().left - centred.left).toBeCloseTo(20, 0);

		document.querySelector<HTMLButtonElement>('[data-testid="reset"]')!.click();

		expect(pane().getBoundingClientRect().left).toBeCloseTo(centred.left, 0);
		ref.forceClose();
	});

	it('reaches reset() with viewChild(BrnDialogDrag) or #drag when hlmDialogDrag is on an element of a service dialog template', async () => {
		await render('', {});
		const ref = TestBed.inject(HlmDialogService).open(ServiceContentWithInputs, {
			context: { boundary: 'viewport', step: 10, disabled: false },
		});
		await settle();
		const centred = pane().getBoundingClientRect();

		for (const reset of ['reset-view-child', 'reset-template']) {
			drag(handle(), 20, 15);
			await nextFrame();
			expect(pane().getBoundingClientRect().left - centred.left).toBeCloseTo(20, 0);

			document.querySelector<HTMLButtonElement>(`[data-testid="${reset}"]`)!.click();

			expect(pane().getBoundingClientRect().left).toBeCloseTo(centred.left, 0);
			expect(pane().getBoundingClientRect().top).toBeCloseTo(centred.top, 0);
		}
		ref.forceClose();
	});

	it('takes the inputs of hlmDialogDrag on an element of a service dialog template', async () => {
		await render('', {});
		const service = TestBed.inject(HlmDialogService);
		const open = async (context: { boundary: BrnDialogDragBoundary; step: number; disabled: boolean }) => {
			const ref = service.open(ServiceContentWithInputs, { context });
			await settle();
			return ref;
		};
		const close = async (ref: { forceClose(): void }) => {
			ref.forceClose();
			await waitFor(() => expect(document.querySelector('[data-testid="handle"]')).toBeNull());
		};
		const move = () => document.querySelector<HTMLButtonElement>('[data-testid="move"]')!;

		// keyboardStep
		let ref = await open({ boundary: 'viewport', step: 3, disabled: false });
		const centred = pane().getBoundingClientRect();
		move().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
		expect(pane().getBoundingClientRect().top - centred.top).toBeCloseTo(3, 0);
		await close(ref);

		// boundary
		const area = document.createElement('div');
		area.style.cssText = 'position:fixed;left:0;top:0;width:500px;height:400px';
		document.body.appendChild(area);
		ref = await open({ boundary: area, step: 10, disabled: false });
		drag(handle(), 5000, 5000);
		await waitFor(() => {
			expect(pane().getBoundingClientRect().right).toBeCloseTo(500, 0);
			expect(pane().getBoundingClientRect().bottom).toBeCloseTo(400, 0);
		});
		await close(ref);
		area.remove();

		// the disabled input
		ref = await open({ boundary: 'viewport', step: 10, disabled: true });
		expect(move().getAttribute('aria-disabled')).toBe('true');
		expect(handle().hasAttribute('data-disabled')).toBe(true);
		await close(ref);
	});

	it('leaves the handle and the move button of an inner dialog without hlmDialogDrag to their own dialog', async () => {
		const { fixture } = await render(PlainDialogInsideDraggableHost);
		await waitFor(() => expect(byTestId('outer-handle')).toBeTruthy());
		for (let i = 0; i < 3; i++) await nextFrame();
		const outerPane = byTestId('outer-handle').closest<HTMLElement>('.cdk-overlay-pane')!;
		drag(byTestId('outer-handle'), 20, 15);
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
		expect(fixture.componentInstance.outerMoves).toEqual([{ x: 20, y: 15 }]);
	});

	it('gives a dialog opened through HlmDialogService from inside a draggable dialog no drag of the outer one', async () => {
		const { fixture } = await render(PlainDialogInsideDraggableHost);
		await waitFor(() => expect(byTestId('outer-handle')).toBeTruthy());
		for (let i = 0; i < 3; i++) await nextFrame();

		byTestId('open-service').click();
		await waitFor(() => expect(byTestId('move')).toBeTruthy());
		await nextFrame();

		// The service opens without a view container: the opened component does not see the outer drag.
		expect(byTestId('move').getAttribute('aria-disabled')).toBe('true');
		expect(byTestId('handle').hasAttribute('data-disabled')).toBe(true);
		byTestId('move').dispatchEvent(
			new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
		);
		expect(fixture.componentInstance.outerMoves).toEqual([]);
	});

	it('styles the component of a service dialog with data-moving through the host directive', async () => {
		await render('', {});
		const ref = TestBed.inject(HlmDialogService).open(DraggableServiceContent);
		await settle();
		const content = document.querySelector<HTMLElement>('[data-testid="service-content"]')!;
		expect(content.classList).toContain('data-moving:cursor-move');
		expect(content.classList).toContain('data-moving:select-none');

		const rect = handle().getBoundingClientRect();
		const init = (x: number, buttons: number): MouseEventInit => ({
			bubbles: true,
			cancelable: true,
			clientX: x,
			clientY: rect.top + 5,
			button: 0,
			buttons,
			detail: 1,
			view: window,
		});
		handle().dispatchEvent(new MouseEvent('mousedown', init(rect.left + 5, 1)));
		document.dispatchEvent(new MouseEvent('mousemove', init(rect.left + 25, 1)));
		document.dispatchEvent(new MouseEvent('mousemove', init(rect.left + 35, 1)));
		await waitFor(() => expect(content.hasAttribute('data-moving')).toBe(true));
		document.dispatchEvent(new MouseEvent('mouseup', init(rect.left + 35, 0)));
		await waitFor(() => expect(content.hasAttribute('data-moving')).toBe(false));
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

	it('moves with the arrow keys on the move button the author placed, after the first field', async () => {
		await render(MoveButtonDialogHost);
		await settle();
		const button = document.querySelector<HTMLButtonElement>('[data-testid="move"]')!;
		const field = document.querySelector<HTMLInputElement>('[data-testid="field"]')!;

		expect(button.getAttribute('type')).toBe('button');
		expect(document.getElementById(button.getAttribute('aria-describedby')!)?.textContent).toBe(
			'Arrow keys move the dialog.',
		);
		await waitFor(() => expect(document.activeElement).toBe(field));

		const centred = pane().getBoundingClientRect();
		button.focus();
		button.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }));
		expect(pane().getBoundingClientRect().top - centred.top).toBeCloseTo(10, 0);
		button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }));
		expect(pane().getBoundingClientRect().top).toBeCloseTo(centred.top, 0);
	});

	it('does not move while hlmDialogDragDisabled is set, styles the content while it moves and the handle while it cannot', async () => {
		const { fixture } = await render(DraggableDialogHost);
		await settle();
		const content = document.querySelector('hlm-dialog-content')!;
		expect(content.classList).toContain('data-moving:cursor-move');
		expect(content.classList).toContain('data-moving:select-none');
		fixture.componentInstance.disabled.set(true);
		fixture.detectChanges();
		const before = pane().getBoundingClientRect();

		drag(handle(), 20, 15);
		await nextFrame();

		expect(pane().getBoundingClientRect().left).toBe(before.left);
		expect(fixture.componentInstance.moves).toEqual([]);
		// The handle drops the move cursor, touch-none and select-none while moving is off.
		expect(handle().hasAttribute('data-disabled')).toBe(true);
		expect(handle().classList).toContain('data-disabled:cursor-auto');
		expect(handle().classList).toContain('data-disabled:touch-auto');
		expect(handle().classList).toContain('data-disabled:select-auto');
	});

	it('leaves a dialog opened through the service with a component without HlmDialogDrag as it was', async () => {
		await render('', {});
		const ref = TestBed.inject(HlmDialogService).open(ServiceContentWithHandle);
		await settle();
		const before = pane().getBoundingClientRect();

		drag(handle(), 20, 15);
		await nextFrame();

		expect(pane().getBoundingClientRect().top).toBe(before.top);
		expect(pane().style.transform).toBe('');
		// Without a drag the handle and the move button are marked disabled.
		expect(handle().hasAttribute('data-disabled')).toBe(true);
		expect(document.querySelector('[data-testid="move"]')!.getAttribute('aria-disabled')).toBe('true');
		ref.forceClose();
	});

	it('keeps the move button, marked disabled, while moving is turned off, so the focus stays on it', async () => {
		const { fixture } = await render(MoveButtonDialogHost);
		await settle();
		const button = document.querySelector<HTMLButtonElement>('[data-testid="move"]')!;
		button.focus();

		fixture.componentInstance.disabled.set(true);
		fixture.detectChanges();
		await nextFrame();

		expect(document.activeElement).toBe(button);
		expect(button.getAttribute('aria-disabled')).toBe('true');
	});
});
