import { Dir } from '@angular/cdk/bidi';
import { CdkDrag, type CdkDragDrop, CdkDropList, DragRef } from '@angular/cdk/drag-drop';
import type { ConnectedPosition } from '@angular/cdk/overlay';
import { ViewportRuler } from '@angular/cdk/scrolling';
import {
	ChangeDetectionStrategy,
	Component,
	ElementRef,
	inject,
	signal,
	viewChild,
	ViewContainerRef,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, waitFor } from '@testing-library/angular';
import { userEvent } from '@vitest/browser/context';
import { finalize } from 'rxjs/operators';
import { BrnDialog } from './brn-dialog';
import { BrnDialogClose } from './brn-dialog-close';
import { BrnDialogContent } from './brn-dialog-content';
import { BrnDialogDrag, type BrnDialogDragBoundary, type BrnDialogDragPosition } from './brn-dialog-drag';
import { BrnDialogDragHandle } from './brn-dialog-drag-handle';
import { BrnDialogMoveButton } from './brn-dialog-move-button';
import { BrnDialogService } from './brn-dialog.service';

const CONTENT_STYLE = 'display:block;width:300px;height:200px;background:white';

@Component({
	imports: [BrnDialog, BrnDialogContent, BrnDialogDrag, BrnDialogDragHandle, BrnDialogClose, BrnDialogMoveButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog [state]="state()" (closed)="state.set('closed')">
			<ng-template brnDialogContent>
				<section
					brnDialogDrag
					#dragRef="brnDialogDrag"
					[brnDialogDragDisabled]="disabled()"
					[boundary]="boundary()"
					(moved)="moves.push($event)"
					data-testid="content"
					[style]="contentStyle()"
				>
					@if (showHeader()) {
						<header brnDialogDragHandle data-testid="handle" (click)="handleClicks = handleClicks + 1">
							<span data-testid="title">Title</span>
							<button data-testid="handle-button" (click)="buttonClicks = buttonClicks + 1">Action</button>
							<label data-testid="handle-label">Label</label>
						</header>
					}
					<input data-testid="field" />
					<button brnDialogClose>Close</button>
					<button data-testid="capture" (click)="dragDirective = dragRef">Capture</button>
					<button brnDialogMoveButton data-testid="move">Move</button>
				</section>
			</ng-template>
		</div>
	`,
})
class DraggableDialog {
	public readonly dialog = viewChild.required(BrnDialog);
	public dragDirective?: BrnDialogDrag;
	public readonly state = signal<'open' | 'closed'>('open');
	public readonly disabled = signal(false);
	public readonly boundary = signal<BrnDialogDragBoundary>('viewport');
	public readonly showHeader = signal(true);
	public readonly contentStyle = signal(CONTENT_STYLE);
	public readonly moves: BrnDialogDragPosition[] = [];
	public handleClicks = 0;
	public buttonClicks = 0;
}

@Component({
	imports: [BrnDialogDrag, BrnDialogDragHandle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [BrnDialogDrag],
	host: { style: CONTENT_STYLE, 'data-testid': 'content' },
	template: `
		<header brnDialogDragHandle data-testid="handle">Title</header>
	`,
})
class DraggableDialogComponent {}

@Component({
	imports: [BrnDialog, BrnDialogContent, BrnDialogDrag, BrnDialogDragHandle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog state="open">
			<ng-template brnDialogContent>
				<section brnDialogDrag data-testid="outer" style="${CONTENT_STYLE}">
					<header brnDialogDragHandle data-testid="outer-handle">Outer</header>
					<div brnDialog #inner="brnDialog">
						<ng-template brnDialogContent>
							<section brnDialogDrag data-testid="inner" style="display:block;width:150px;height:100px">
								<header brnDialogDragHandle data-testid="inner-handle">Inner</header>
							</section>
						</ng-template>
					</div>
					<button data-testid="open-inner" (click)="inner.open()">Open</button>
				</section>
			</ng-template>
		</div>
	`,
})
class NestedDialogs {}

@Component({
	imports: [BrnDialog, BrnDialogContent, BrnDialogDrag, BrnDialogDragHandle, BrnDialogMoveButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog state="open">
			<ng-template brnDialogContent>
				<section brnDialogDrag (moved)="outerMoves.push($event)" data-testid="outer" style="${CONTENT_STYLE}">
					<header brnDialogDragHandle data-testid="outer-handle">Outer</header>
					<div brnDialog #inner="brnDialog">
						<ng-template brnDialogContent>
							<section data-testid="inner" style="display:block;width:150px;height:100px">
								<header brnDialogDragHandle data-testid="inner-handle">Inner</header>
								<button brnDialogMoveButton data-testid="inner-move">Move</button>
							</section>
						</ng-template>
					</div>
					<button data-testid="open-inner" (click)="inner.open()">Open</button>
				</section>
			</ng-template>
		</div>
	`,
})
class PlainDialogInsideDraggable {
	public readonly outerMoves: BrnDialogDragPosition[] = [];
}

@Component({
	imports: [BrnDialog, BrnDialogContent, BrnDialogDrag, BrnDialogDragHandle, BrnDialogMoveButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog state="open">
			<ng-template brnDialogContent>
				<section data-testid="outer" style="${CONTENT_STYLE}">
					<header brnDialogDragHandle data-testid="outer-handle">Outer</header>
					<button brnDialogMoveButton data-testid="outer-move">Move</button>
					<div brnDialog #inner="brnDialog">
						<ng-template brnDialogContent>
							<section brnDialogDrag data-testid="inner" style="display:block;width:150px;height:100px">
								<header brnDialogDragHandle data-testid="inner-handle">Inner</header>
								<button brnDialogMoveButton data-testid="inner-move">Move</button>
							</section>
						</ng-template>
					</div>
					<button data-testid="open-inner" (click)="inner.open()">Open</button>
				</section>
			</ng-template>
		</div>
	`,
})
class DraggableDialogInsidePlain {}

@Component({
	imports: [BrnDialogDragHandle, BrnDialogMoveButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { style: 'display:block;width:150px;height:100px', 'data-testid': 'inner' },
	template: `
		<header brnDialogDragHandle data-testid="inner-handle">Inner</header>
		<button brnDialogMoveButton data-testid="inner-move">Move</button>
	`,
})
class PlainServiceContent {}

/** Opens PlainServiceContent through BrnDialogService with its own view container, inside the outer drag. */
@Component({
	selector: 'brn-open-from-inside',
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button data-testid="open-inner" (click)="open()">Open</button>
	`,
})
class OpenFromInside {
	private readonly _service = inject(BrnDialogService);
	private readonly _vcr = inject(ViewContainerRef);
	public open(): void {
		this._service.open(PlainServiceContent, this._vcr);
	}
}

@Component({
	imports: [BrnDialog, BrnDialogContent, BrnDialogDrag, BrnDialogDragHandle, OpenFromInside],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog state="open">
			<ng-template brnDialogContent>
				<section brnDialogDrag (moved)="outerMoves.push($event)" data-testid="outer" style="${CONTENT_STYLE}">
					<header brnDialogDragHandle data-testid="outer-handle">Outer</header>
					<brn-open-from-inside />
				</section>
			</ng-template>
		</div>
	`,
})
class ServiceDialogFromInsideDraggable {
	public readonly outerMoves: BrnDialogDragPosition[] = [];
}

@Component({
	imports: [BrnDialog, BrnDialogContent, BrnDialogDrag, BrnDialogDragHandle, BrnDialogMoveButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button #anchor style="position:fixed;left:100px;top:100px">Anchor</button>
		<div brnDialog state="open" [attachTo]="anchor" [attachPositions]="positions">
			<ng-template brnDialogContent>
				<section brnDialogDrag (moved)="moves.push($event)" data-testid="attached" style="${CONTENT_STYLE}">
					<header brnDialogDragHandle data-testid="attached-handle">Title</header>
					<button brnDialogMoveButton data-testid="attached-move">Move</button>
				</section>
			</ng-template>
		</div>
	`,
})
class AttachedDialog {
	public readonly positions: ConnectedPosition[] = [
		{ originX: 'start', originY: 'bottom', overlayX: 'start', overlayY: 'top', offsetY: 8 },
	];
	public readonly moves: BrnDialogDragPosition[] = [];
}

@Component({
	imports: [Dir, BrnDialog, BrnDialogContent, BrnDialogDrag, BrnDialogDragHandle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div dir="rtl">
			<div brnDialog state="open">
				<ng-template brnDialogContent>
					<section brnDialogDrag [boundary]="area()" data-testid="rtl-content" style="${CONTENT_STYLE}">
						<header brnDialogDragHandle>Title</header>
					</section>
				</ng-template>
			</div>
		</div>
	`,
})
class RtlDialog {
	public readonly area = signal<BrnDialogDragBoundary>('viewport');
}

@Component({
	imports: [CdkDropList, CdkDrag, BrnDialog, BrnDialogContent, BrnDialogDrag, BrnDialogDragHandle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div cdkDropList (cdkDropListDropped)="dropped = dropped + 1">
			<div cdkDrag>
				Card
				<div brnDialog state="open">
					<ng-template brnDialogContent>
						<section brnDialogDrag (moved)="moves.push($event)" style="${CONTENT_STYLE}">
							<header brnDialogDragHandle data-testid="list-dialog-handle">Edit card</header>
						</section>
					</ng-template>
				</div>
			</div>
		</div>
	`,
})
class DialogInsideDropList {
	public dropped = 0;
	public readonly moves: BrnDialogDragPosition[] = [];
}

@Component({
	imports: [CdkDrag, BrnDialog, BrnDialogContent, BrnDialogDrag, BrnDialogDragHandle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div cdkDrag>
			Card
			<div brnDialog state="open">
				<ng-template brnDialogContent>
					<section brnDialogDrag style="${CONTENT_STYLE}">
						<header brnDialogDragHandle data-testid="drag-dialog-handle">Edit card</header>
					</section>
				</ng-template>
			</div>
		</div>
	`,
})
class DialogInsideDraggable {}

@Component({
	imports: [CdkDropList, CdkDrag, BrnDialog, BrnDialogContent, BrnDialogDrag, BrnDialogDragHandle],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog state="open">
			<ng-template brnDialogContent>
				<section brnDialogDrag style="${CONTENT_STYLE}">
					<header brnDialogDragHandle>Sort</header>
					<div cdkDropList (cdkDropListDropped)="drop($event)">
						@for (item of items; track item) {
							<div cdkDrag [attr.data-testid]="'item-' + item" style="height:40px">{{ item }}</div>
						}
					</div>
				</section>
			</ng-template>
		</div>
	`,
})
class DropListInsideDialog {
	public items = ['a', 'b'];
	public drop(event: CdkDragDrop<string[]>): void {
		const items = [...this.items];
		const [moved] = items.splice(event.previousIndex, 1);
		items.splice(event.currentIndex, 0, moved);
		this.items = items;
	}
}

function byTestId(id: string): HTMLElement {
	const element = document.querySelector<HTMLElement>(`[data-testid="${id}"]`);
	if (!element) throw new Error(`[data-testid="${id}"] not found`);
	return element;
}

function paneOf(element: HTMLElement): HTMLElement {
	return element.closest<HTMLElement>('.cdk-overlay-pane')!;
}

function centre(element: HTMLElement): { x: number; y: number } {
	const rect = element.getBoundingClientRect();
	return { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
}

function mouse(type: string, target: EventTarget, x: number, y: number): MouseEvent {
	const event = new MouseEvent(type, {
		bubbles: true,
		cancelable: true,
		composed: true,
		clientX: x,
		clientY: y,
		button: 0,
		buttons: type === 'mouseup' ? 0 : 1,
		detail: 1,
		view: window,
	});
	target.dispatchEvent(event);
	return event;
}

/** Presses on `element`, moves the pointer by (dx, dy) in steps and releases it. */
function drag(element: HTMLElement, dx: number, dy: number, steps = 5): MouseEvent {
	const start = centre(element);
	const down = mouse('mousedown', element, start.x, start.y);
	for (let step = 1; step <= steps; step++) {
		mouse('mousemove', document, start.x + (dx * step) / steps, start.y + (dy * step) / steps);
	}
	mouse('mouseup', document, start.x + dx, start.y + dy);
	return down;
}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

function expectInsideViewport(element: HTMLElement): void {
	const rect = element.getBoundingClientRect();
	expect(rect.left).toBeGreaterThanOrEqual(-0.5);
	expect(rect.top).toBeGreaterThanOrEqual(-0.5);
	expect(rect.right).toBeLessThanOrEqual(window.innerWidth + 0.5);
	expect(rect.bottom).toBeLessThanOrEqual(window.innerHeight + 0.5);
}

/** Waits until the pane stops moving: the overlay's own styles load with the first dialog. */
async function settled(pane: HTMLElement): Promise<void> {
	let last = '';
	for (let frame = 0; frame < 20; frame++) {
		await nextFrame();
		const rect = JSON.stringify(pane.getBoundingClientRect());
		if (rect === last) return;
		last = rect;
	}
}

async function openDraggable(componentProperties: Partial<DraggableDialog> = {}) {
	const view = await render(DraggableDialog, { componentProperties });
	await waitFor(() => expect(byTestId('handle')).toBeTruthy());
	await settled(paneOf(byTestId('content')));
	return view;
}

describe('BrnDialogDrag', () => {
	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
		vi.restoreAllMocks();
		vi.unstubAllGlobals();
	});

	it('moves the overlay pane, not the content, by a handle that is projected into a template dialog', async () => {
		const { fixture } = await openDraggable();
		const content = byTestId('content');
		const pane = paneOf(content);
		const before = pane.getBoundingClientRect();

		drag(byTestId('title'), 40, 30);
		await nextFrame();

		const after = pane.getBoundingClientRect();
		expect(after.left - before.left).toBeCloseTo(40, 0);
		expect(after.top - before.top).toBeCloseTo(30, 0);
		expect(content.style.transform).toBe('');
		expect(fixture.componentInstance.moves).toEqual([{ x: 40, y: 30 }]);
	});

	it('moves a dialog that opened without a handle by a handle rendered later', async () => {
		const { fixture } = await render(DraggableDialog, { componentProperties: { showHeader: signal(false) } });
		await waitFor(() => expect(byTestId('content')).toBeTruthy());
		const pane = paneOf(byTestId('content'));
		await settled(pane);
		expect(document.querySelector('[data-testid="handle"]')).toBeNull();

		fixture.componentInstance.showHeader.set(true);
		fixture.detectChanges();
		await waitFor(() => expect(byTestId('handle')).toBeTruthy());

		const before = pane.getBoundingClientRect();
		drag(byTestId('title'), -50, 30);
		await nextFrame();

		expect(pane.getBoundingClientRect().left - before.left).toBeCloseTo(-50, 0);
	});

	it('moves by a handle rendered again after it was removed', async () => {
		const { fixture } = await openDraggable();
		const first = byTestId('handle');
		fixture.componentInstance.showHeader.set(false);
		fixture.detectChanges();
		await waitFor(() => expect(document.querySelector('[data-testid="handle"]')).toBeNull());
		fixture.componentInstance.showHeader.set(true);
		fixture.detectChanges();
		await waitFor(() => expect(byTestId('handle')).toBeTruthy());
		expect(byTestId('handle')).not.toBe(first);

		const pane = paneOf(byTestId('content'));
		const before = pane.getBoundingClientRect();
		drag(byTestId('title'), -50, 30);
		await nextFrame();

		expect(pane.getBoundingClientRect().left - before.left).toBeCloseTo(-50, 0);
	});

	it('moves a dialog opened through the service with a component that carries the directive', async () => {
		await render('', {});
		const ref = TestBed.inject(BrnDialogService).open(DraggableDialogComponent);
		await waitFor(() => expect(byTestId('handle')).toBeTruthy());
		await nextFrame();

		const pane = paneOf(byTestId('content'));
		const before = pane.getBoundingClientRect();
		drag(byTestId('handle'), 40, -30);
		await nextFrame();

		const after = pane.getBoundingClientRect();
		expect(after.left - before.left).toBeCloseTo(40, 0);
		expect(after.top - before.top).toBeCloseTo(-30, 0);
		ref.forceClose();
	});

	it('does not move below the drag threshold, so a click on the handle stays a click', async () => {
		const { fixture } = await openDraggable();
		const pane = paneOf(byTestId('content'));
		const before = pane.getBoundingClientRect();

		drag(byTestId('title'), 2, 1, 1);
		byTestId('title').click();
		await nextFrame();

		expect(pane.getBoundingClientRect().left).toBe(before.left);
		expect(fixture.componentInstance.moves).toEqual([]);
		expect(fixture.componentInstance.handleClicks).toBe(1);
	});

	it('never starts a move from a control inside the handle, and the control keeps its click', async () => {
		const { fixture } = await openDraggable();
		const pane = paneOf(byTestId('content'));
		const button = byTestId('handle-button');
		const before = pane.getBoundingClientRect();

		const down = drag(button, 80, 80);
		button.click();
		await nextFrame();

		expect(down.defaultPrevented).toBe(false);
		expect(pane.getBoundingClientRect().left).toBe(before.left);
		expect(fixture.componentInstance.buttonClicks).toBe(1);

		// The next press on the handle itself moves the dialog again.
		drag(byTestId('title'), 30, 0);
		await nextFrame();
		expect(pane.getBoundingClientRect().left - before.left).toBeCloseTo(30, 0);
	});

	it('keeps the focus where it is and selects no text on a real press on the handle', async () => {
		await openDraggable();
		const field = byTestId('field') as HTMLInputElement;
		field.focus();
		window.getSelection()?.removeAllRanges();

		await userEvent.dblClick(byTestId('title'));

		expect(document.activeElement).toBe(field);
		expect(window.getSelection()?.toString() ?? '').toBe('');
	});

	it('keeps a press on a label inside the handle a press on a control', async () => {
		await openDraggable();
		const pane = paneOf(byTestId('content'));
		const before = pane.getBoundingClientRect();

		const down = drag(byTestId('handle-label'), 30, 30);
		await nextFrame();

		expect(down.defaultPrevented).toBe(false);
		expect(pane.getBoundingClientRect().left).toBe(before.left);
	});

	it('marks the content with data-moving while a pointer move is in progress', async () => {
		await openDraggable();
		const content = byTestId('content');
		const start = centre(byTestId('title'));

		mouse('mousedown', byTestId('title'), start.x, start.y);
		mouse('mousemove', document, start.x + 20, start.y + 20);
		mouse('mousemove', document, start.x + 30, start.y + 30);
		await waitFor(() => expect(content.hasAttribute('data-moving')).toBe(true));

		mouse('mouseup', document, start.x + 30, start.y + 30);
		await waitFor(() => expect(content.hasAttribute('data-moving')).toBe(false));
	});

	it('keeps the pane inside the viewport while it moves', async () => {
		await openDraggable();
		const pane = paneOf(byTestId('content'));

		drag(byTestId('title'), -5000, -5000);
		await nextFrame();
		expectInsideViewport(pane);
		expect(pane.getBoundingClientRect().left).toBeCloseTo(0, 0);
		expect(pane.getBoundingClientRect().top).toBeCloseTo(0, 0);

		drag(byTestId('title'), 10000, 10000);
		await nextFrame();
		expectInsideViewport(pane);
	});

	it('moves the pane back inside a boundary that shrank during a pointer move as the move ends, and emits that position', async () => {
		const area = document.createElement('div');
		area.style.cssText = 'position:fixed;left:0;top:0;width:500px;height:400px';
		document.body.appendChild(area);
		const { fixture } = await openDraggable();
		const pane = paneOf(byTestId('content'));
		const centred = pane.getBoundingClientRect();
		fixture.componentInstance.boundary.set(area);
		fixture.detectChanges();
		await waitFor(() => expect(pane.getBoundingClientRect().right).toBeLessThanOrEqual(500.5));

		const start = centre(byTestId('title'));
		mouse('mousedown', byTestId('title'), start.x, start.y);
		for (let step = 1; step <= 5; step++) mouse('mousemove', document, start.x + 100 * step, start.y);
		expect(pane.getBoundingClientRect().right).toBeCloseTo(500, 0);
		area.style.width = '400px';
		mouse('mouseup', document, start.x + 500, start.y);

		const after = pane.getBoundingClientRect();
		expect(after.right).toBeCloseTo(400, 0);
		expect(fixture.componentInstance.moves.at(-1)).toEqual({
			x: Math.round(after.left - centred.left),
			y: Math.round(after.top - centred.top),
		});
		area.remove();
	});

	it('keeps the pane inside the viewport when its content grows', async () => {
		const { fixture } = await openDraggable();
		const pane = paneOf(byTestId('content'));

		drag(byTestId('title'), 0, 10000);
		await nextFrame();
		expect(pane.getBoundingClientRect().bottom).toBeCloseTo(window.innerHeight, 0);

		fixture.componentInstance.contentStyle.set('display:block;width:300px;height:400px;background:white');
		fixture.detectChanges();

		await waitFor(() => expect(pane.getBoundingClientRect().height).toBe(400));
		await waitFor(() => expectInsideViewport(pane));
	});

	it('keeps the top start corner of a dialog larger than a custom boundary inside it', async () => {
		const area = document.createElement('div');
		area.style.cssText = 'position:fixed;left:10px;top:20px;width:200px;height:150px';
		document.body.appendChild(area);
		const { fixture } = await openDraggable();
		const pane = paneOf(byTestId('content'));
		// The pane (300 x 200) is centred and wider and taller than the area: no pointer move involved.
		expect(pane.getBoundingClientRect().left).toBeGreaterThan(10);

		fixture.componentInstance.boundary.set(area);
		fixture.detectChanges();

		await waitFor(() => {
			expect(pane.getBoundingClientRect().left).toBeCloseTo(10, 0);
			expect(pane.getBoundingClientRect().top).toBeCloseTo(20, 0);
		});

		// On a viewport change CDK alone would centre a pane larger than its boundary; the header stays reachable.
		area.style.left = '30px';
		window.dispatchEvent(new Event('resize'));
		await new Promise((resolve) => setTimeout(resolve, 100));
		await waitFor(() => {
			expect(pane.getBoundingClientRect().left).toBeCloseTo(30, 0);
			expect(pane.getBoundingClientRect().top).toBeCloseTo(20, 0);
		});
		area.remove();
	});

	it('takes the boundary as an ElementRef of a page element', async () => {
		const area = document.createElement('div');
		area.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:300px';
		document.body.appendChild(area);
		const { fixture } = await openDraggable();
		fixture.componentInstance.boundary.set(new ElementRef(area));
		fixture.detectChanges();
		const pane = paneOf(byTestId('content'));

		drag(byTestId('title'), 5000, 5000);

		await waitFor(() => {
			expect(pane.getBoundingClientRect().right).toBeCloseTo(400, 0);
			expect(pane.getBoundingClientRect().bottom).toBeCloseTo(300, 0);
		});
		area.remove();
	});

	it('keeps the top start corner inside a smaller boundary in a right-to-left dialog', async () => {
		const area = document.createElement('div');
		area.style.cssText = 'position:fixed;left:10px;top:20px;width:200px;height:150px';
		document.body.appendChild(area);
		const { fixture } = await render(RtlDialog);
		await waitFor(() => expect(byTestId('rtl-content')).toBeTruthy());
		const pane = paneOf(byTestId('rtl-content'));
		await settled(pane);
		expect(getComputedStyle(pane).direction).toBe('rtl');

		fixture.componentInstance.area.set(area);
		fixture.detectChanges();

		await waitFor(() => {
			expect(pane.getBoundingClientRect().right).toBeCloseTo(210, 0);
			expect(pane.getBoundingClientRect().top).toBeCloseTo(20, 0);
		});
		area.remove();
	});

	// CDK's drag re-contains a pane it has moved on a window resize by itself; the directive's own window
	// subscription is what the test of a dialog larger than its boundary covers.
	it('keeps a pane moved only with the keys inside a narrower boundary after a window resize', async () => {
		const area = document.createElement('div');
		area.style.cssText = 'position:fixed;left:0;top:0;width:400px;height:400px';
		document.body.appendChild(area);
		const { fixture } = await openDraggable();
		fixture.componentInstance.boundary.set(area);
		fixture.detectChanges();
		const pane = paneOf(byTestId('content'));
		const move = byTestId('move');
		for (let i = 0; i < 10; i++) {
			move.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }));
		}
		await waitFor(() => expect(pane.getBoundingClientRect().right).toBeCloseTo(400, 0));

		area.style.width = '350px';
		window.dispatchEvent(new Event('resize'));

		await waitFor(() => expect(pane.getBoundingClientRect().right).toBeCloseTo(350, 0));
		area.remove();
	});

	it('leaves a dialog taller than the viewport limited to it by the overlay, so its header stays inside', async () => {
		const { fixture } = await openDraggable();
		const pane = paneOf(byTestId('content'));

		fixture.componentInstance.contentStyle.set(`display:block;width:300px;height:${window.innerHeight * 2}px`);
		fixture.detectChanges();

		await waitFor(() => expect(pane.getBoundingClientRect().top).toBeCloseTo(0, 0));
		const header = byTestId('handle').getBoundingClientRect();
		expect(header.top).toBeGreaterThanOrEqual(-0.5);
		expect(header.bottom).toBeLessThanOrEqual(window.innerHeight);
	});

	it('centres the dialog again on a double click on the handle', async () => {
		const { fixture } = await openDraggable();
		const pane = paneOf(byTestId('content'));
		const centred = pane.getBoundingClientRect();

		drag(byTestId('title'), 70, 50);
		await nextFrame();
		byTestId('title').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 }));
		await nextFrame();

		expect(pane.getBoundingClientRect().left).toBeCloseTo(centred.left, 0);
		expect(pane.getBoundingClientRect().top).toBeCloseTo(centred.top, 0);
		expect(fixture.componentInstance.moves.at(-1)).toEqual({ x: 0, y: 0 });
	});

	it('does not recentre on a double click on a control inside the handle', async () => {
		await openDraggable();
		const pane = paneOf(byTestId('content'));

		drag(byTestId('title'), 70, 50);
		await nextFrame();
		const moved = pane.getBoundingClientRect();
		byTestId('handle-button').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 }));
		await nextFrame();

		expect(pane.getBoundingClientRect().left).toBe(moved.left);
	});

	it('does not move while brnDialogDragDisabled is set, and marks the handle data-disabled', async () => {
		const { fixture } = await openDraggable();
		fixture.componentInstance.disabled.set(true);
		fixture.detectChanges();
		const pane = paneOf(byTestId('content'));
		const before = pane.getBoundingClientRect();

		expect(byTestId('handle').hasAttribute('data-disabled')).toBe(true);

		const down = drag(byTestId('title'), 60, 40);
		byTestId('title').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 }));
		await nextFrame();

		expect(pane.getBoundingClientRect().left).toBe(before.left);
		expect(fixture.componentInstance.moves).toEqual([]);
		// A handle that cannot move leaves the press to the browser.
		expect(down.defaultPrevented).toBe(false);

		fixture.componentInstance.disabled.set(false);
		fixture.detectChanges();
		expect(byTestId('handle').hasAttribute('data-disabled')).toBe(false);
	});

	it('leaves a dialog attached to an element where the overlay puts it, also after a resize', async () => {
		const { fixture } = await render(AttachedDialog);
		await waitFor(() => expect(byTestId('attached-handle')).toBeTruthy());
		const pane = paneOf(byTestId('attached'));
		await settled(pane);
		const placed = pane.getBoundingClientRect();
		expect(placed.left).toBeCloseTo(100, 0);

		drag(byTestId('attached-handle'), 40, 30);
		await nextFrame();
		expect(pane.getBoundingClientRect().left).toBeCloseTo(placed.left, 0);
		const key = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
		byTestId('attached-move').dispatchEvent(key);
		expect(key.defaultPrevented).toBe(false);
		window.dispatchEvent(new Event('resize'));
		await new Promise((resolve) => setTimeout(resolve, 100));

		expect(pane.getBoundingClientRect().left).toBeCloseTo(placed.left, 0);
		expect(pane.getBoundingClientRect().top).toBeCloseTo(placed.top, 0);
		expect(fixture.componentInstance.moves).toEqual([]);
		expect(byTestId('attached-move').getAttribute('aria-disabled')).toBe('true');
		expect(byTestId('attached-handle').hasAttribute('data-disabled')).toBe(true);
	});

	it('moves a dialog with attachTo and no attachPositions, which the overlay centres', async () => {
		const { fixture } = await render(AttachedDialog, { componentProperties: { positions: [] } });
		await waitFor(() => expect(byTestId('attached-handle')).toBeTruthy());
		const pane = paneOf(byTestId('attached'));
		await settled(pane);
		const before = pane.getBoundingClientRect();

		drag(byTestId('attached-handle'), 40, 30);
		await nextFrame();

		expect(pane.getBoundingClientRect().left - before.left).toBeCloseTo(40, 0);
		expect(fixture.componentInstance.moves).toEqual([{ x: 40, y: 30 }]);
		expect(byTestId('attached-handle').hasAttribute('data-disabled')).toBe(false);
	});

	it('starts centred on every opening', async () => {
		const { fixture } = await openDraggable();
		const centred = paneOf(byTestId('content')).getBoundingClientRect();
		drag(byTestId('title'), 40, 30);
		await nextFrame();
		expect(paneOf(byTestId('content')).getBoundingClientRect().left - centred.left).toBeCloseTo(40, 0);

		fixture.componentInstance.state.set('closed');
		fixture.detectChanges();
		await waitFor(() => expect(document.querySelector('[data-testid="content"]')).toBeNull());
		fixture.componentInstance.state.set('open');
		fixture.detectChanges();
		await waitFor(() => expect(byTestId('handle')).toBeTruthy());
		await settled(paneOf(byTestId('content')));

		const reopened = paneOf(byTestId('content')).getBoundingClientRect();
		expect(reopened.left).toBeCloseTo(centred.left, 0);
		expect(reopened.top).toBeCloseTo(centred.top, 0);
	});

	it('starts centred again when the dialog is reopened while it is closing, without emitting moved', async () => {
		const { fixture } = await openDraggable();
		const content = byTestId('content');
		const pane = paneOf(content);
		const centred = pane.getBoundingClientRect();
		drag(byTestId('title'), 40, 30);
		await nextFrame();
		expect(pane.getBoundingClientRect().left - centred.left).toBeCloseTo(40, 0);

		const dialog = fixture.componentInstance.dialog();
		dialog.close();
		dialog.open();
		fixture.detectChanges();
		await nextFrame();

		// The same content, reopened during its exit, not a new opening.
		expect(byTestId('content')).toBe(content);
		expect(pane.getBoundingClientRect().left).toBeCloseTo(centred.left, 0);
		expect(pane.getBoundingClientRect().top).toBeCloseTo(centred.top, 0);
		expect(fixture.componentInstance.moves).toEqual([{ x: 40, y: 30 }]);
	});

	it('moves the pane back inside a boundary element that shrinks while the pane stands still', async () => {
		const area = document.createElement('div');
		area.style.cssText = 'position:fixed;left:0;top:0;width:500px;height:400px';
		document.body.appendChild(area);
		const { fixture } = await openDraggable();
		fixture.componentInstance.boundary.set(area);
		fixture.detectChanges();
		const pane = paneOf(byTestId('content'));
		for (let i = 0; i < 10; i++) {
			byTestId('move').dispatchEvent(
				new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }),
			);
		}
		await waitFor(() => expect(pane.getBoundingClientRect().right).toBeCloseTo(500, 0));

		// No window resize: only the boundary element changes size.
		area.style.width = '400px';

		await waitFor(() => expect(pane.getBoundingClientRect().right).toBeCloseTo(400, 0));
		area.remove();
	});

	it('moves the pane back inside a boundary element that shrinks only by losing its padding', async () => {
		const area = document.createElement('div');
		// The border box is 500px wide; the content box stays 400px wide when the padding goes.
		area.style.cssText = 'position:fixed;left:0;top:0;width:400px;padding-right:100px;height:400px';
		document.body.appendChild(area);
		const { fixture } = await openDraggable();
		fixture.componentInstance.boundary.set(area);
		fixture.detectChanges();
		const pane = paneOf(byTestId('content'));
		for (let i = 0; i < 10; i++) {
			byTestId('move').dispatchEvent(
				new KeyboardEvent('keydown', { key: 'ArrowRight', shiftKey: true, bubbles: true }),
			);
		}
		await waitFor(() => expect(pane.getBoundingClientRect().right).toBeCloseTo(500, 0));

		// Let the first notification of the newly observed boundary pass, so it cannot hide the change.
		await nextFrame();

		// No window resize and no change of the content box: only the padding goes.
		area.style.paddingRight = '0';

		await waitFor(() => expect(pane.getBoundingClientRect().right).toBeCloseTo(400, 0));
		area.remove();
	});

	it('stops observing a boundary element once the boundary input moves to another one', async () => {
		const observed = new Set<Element>();
		const NativeResizeObserver = window.ResizeObserver;
		class TrackingResizeObserver extends NativeResizeObserver {
			public override observe(target: Element, options?: ResizeObserverOptions): void {
				observed.add(target);
				super.observe(target, options);
			}
			public override unobserve(target: Element): void {
				observed.delete(target);
				super.unobserve(target);
			}
		}
		vi.stubGlobal('ResizeObserver', TrackingResizeObserver);
		const first = document.createElement('div');
		const second = document.createElement('div');
		first.style.cssText = second.style.cssText = 'position:fixed;left:0;top:0;width:500px;height:400px';
		document.body.append(first, second);
		const { fixture } = await openDraggable();

		fixture.componentInstance.boundary.set(first);
		fixture.detectChanges();
		await waitFor(() => expect(observed.has(first)).toBe(true));
		fixture.componentInstance.boundary.set(second);
		fixture.detectChanges();
		await waitFor(() => expect(observed.has(second)).toBe(true));
		expect(observed.has(first)).toBe(false);

		fixture.componentInstance.boundary.set('viewport');
		fixture.detectChanges();
		await waitFor(() => expect(observed.has(second)).toBe(false));
		first.remove();
		second.remove();
	});

	it('keeps the focus trap after a move: Tab wraps inside the dialog, and Escape still closes it', async () => {
		await openDraggable();
		drag(byTestId('title'), 40, 40);
		await nextFrame();

		byTestId('move').focus();
		await userEvent.tab();
		expect(document.activeElement).toBe(byTestId('handle-button'));

		document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
		await waitFor(() => expect(document.querySelector('[data-testid="content"]')).toBeNull());
	});

	it('moves only its own pane in nested dialogs', async () => {
		await render(NestedDialogs);
		await waitFor(() => expect(byTestId('outer-handle')).toBeTruthy());
		byTestId('open-inner').click();
		await waitFor(() => expect(byTestId('inner-handle')).toBeTruthy());
		await nextFrame();

		const outerPane = paneOf(byTestId('outer'));
		const innerPane = paneOf(byTestId('inner'));
		expect(innerPane).not.toBe(outerPane);
		const outerBefore = outerPane.getBoundingClientRect();
		const innerBefore = innerPane.getBoundingClientRect();

		drag(byTestId('inner-handle'), 50, 50);
		await nextFrame();

		expect(innerPane.getBoundingClientRect().left - innerBefore.left).toBeCloseTo(50, 0);
		expect(outerPane.getBoundingClientRect().left).toBe(outerBefore.left);
	});

	it('leaves the handle and the move button of an inner dialog without brnDialogDrag to their own dialog', async () => {
		const withHandles = vi.spyOn(DragRef.prototype, 'withHandles');
		const { fixture } = await render(PlainDialogInsideDraggable);
		await waitFor(() => expect(byTestId('outer-handle')).toBeTruthy());
		const outerPane = paneOf(byTestId('outer'));
		await settled(outerPane);
		drag(byTestId('outer-handle'), 40, 30);
		await nextFrame();
		const moved = outerPane.getBoundingClientRect();
		expect(fixture.componentInstance.outerMoves).toEqual([{ x: 40, y: 30 }]);

		byTestId('open-inner').click();
		await waitFor(() => expect(byTestId('inner-handle')).toBeTruthy());
		await nextFrame();

		expect(byTestId('inner-move').getAttribute('aria-disabled')).toBe('true');
		expect(byTestId('inner-handle').hasAttribute('data-disabled')).toBe(true);
		for (const key of ['ArrowRight', 'Home']) {
			byTestId('inner-move').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
		}
		byTestId('inner-handle').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 }));
		await nextFrame();

		expect(outerPane.getBoundingClientRect().left).toBe(moved.left);
		expect(outerPane.getBoundingClientRect().top).toBe(moved.top);
		expect(fixture.componentInstance.outerMoves).toEqual([{ x: 40, y: 30 }]);
		expect(withHandles.mock.calls.some(([handles]) => handles.includes(byTestId('inner-handle')))).toBe(false);
	});

	it('moves an inner draggable dialog inside an outer one that is not, and leaves the outer controls disabled', async () => {
		await render(DraggableDialogInsidePlain);
		await waitFor(() => expect(byTestId('outer-handle')).toBeTruthy());
		expect(byTestId('outer-move').getAttribute('aria-disabled')).toBe('true');
		expect(byTestId('outer-handle').hasAttribute('data-disabled')).toBe(true);

		byTestId('open-inner').click();
		await waitFor(() => expect(byTestId('inner-handle')).toBeTruthy());
		const innerPane = paneOf(byTestId('inner'));
		await settled(innerPane);
		const before = innerPane.getBoundingClientRect();
		expect(byTestId('inner-move').hasAttribute('aria-disabled')).toBe(false);

		drag(byTestId('inner-handle'), 30, 20);
		await nextFrame();
		expect(innerPane.getBoundingClientRect().left - before.left).toBeCloseTo(30, 0);
		byTestId('inner-move').dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }),
		);
		expect(innerPane.getBoundingClientRect().left).toBeCloseTo(before.left, 0);
	});

	it('leaves the controls of a service dialog opened with a view container inside a draggable dialog to that dialog', async () => {
		const { fixture } = await render(ServiceDialogFromInsideDraggable);
		await waitFor(() => expect(byTestId('outer-handle')).toBeTruthy());
		const outerPane = paneOf(byTestId('outer'));
		await settled(outerPane);
		drag(byTestId('outer-handle'), 40, 30);
		await nextFrame();
		const moved = outerPane.getBoundingClientRect();

		byTestId('open-inner').click();
		await waitFor(() => expect(byTestId('inner-handle')).toBeTruthy());
		await nextFrame();

		expect(byTestId('inner-move').getAttribute('aria-disabled')).toBe('true');
		expect(byTestId('inner-handle').hasAttribute('data-disabled')).toBe(true);
		byTestId('inner-move').dispatchEvent(
			new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }),
		);
		byTestId('inner-handle').dispatchEvent(new MouseEvent('dblclick', { bubbles: true, detail: 2 }));
		await nextFrame();

		expect(outerPane.getBoundingClientRect().left).toBe(moved.left);
		expect(fixture.componentInstance.outerMoves).toEqual([{ x: 40, y: 30 }]);
	});

	it('centres the dialog with reset(), also while moving is turned off', async () => {
		const { fixture } = await openDraggable();
		const pane = paneOf(byTestId('content'));
		const centred = pane.getBoundingClientRect();
		drag(byTestId('title'), 25, 15);
		await nextFrame();
		expect(fixture.componentInstance.moves).toEqual([{ x: 25, y: 15 }]);
		fixture.componentInstance.disabled.set(true);
		fixture.detectChanges();

		byTestId('capture').click();
		fixture.componentInstance.dragDirective!.reset();

		expect(pane.getBoundingClientRect().left).toBeCloseTo(centred.left, 0);
	});

	it('does nothing on reset() after the dialog closed', async () => {
		const { fixture } = await openDraggable();
		byTestId('capture').click();
		const dragDirective = fixture.componentInstance.dragDirective!;

		fixture.componentInstance.state.set('closed');
		fixture.detectChanges();
		await waitFor(() => expect(document.querySelector('[data-testid="content"]')).toBeNull());

		expect(() => dragDirective.reset()).not.toThrow();
	});

	it('does not move by a press anywhere in a dialog that has no handle', async () => {
		const { fixture } = await openDraggable();
		fixture.componentInstance.showHeader.set(false);
		fixture.detectChanges();
		await nextFrame();
		const pane = paneOf(byTestId('content'));
		const before = pane.getBoundingClientRect();

		drag(byTestId('content'), 30, 30);
		await nextFrame();

		expect(pane.getBoundingClientRect().left).toBe(before.left);
	});

	it('moves a dialog declared inside a drop list item, and leaves the list alone', async () => {
		const { fixture } = await render(DialogInsideDropList);
		await waitFor(() => expect(byTestId('list-dialog-handle')).toBeTruthy());
		await nextFrame();
		const pane = paneOf(byTestId('list-dialog-handle'));
		const before = pane.getBoundingClientRect();

		drag(byTestId('list-dialog-handle'), 30, 20);
		await nextFrame();

		expect(pane.getBoundingClientRect().left - before.left).toBeCloseTo(30, 0);
		expect(fixture.componentInstance.moves).toEqual([{ x: 30, y: 20 }]);
		expect(fixture.componentInstance.dropped).toBe(0);
	});

	it('moves a dialog declared inside a draggable', async () => {
		await render(DialogInsideDraggable);
		await waitFor(() => expect(byTestId('drag-dialog-handle')).toBeTruthy());
		await nextFrame();
		const pane = paneOf(byTestId('drag-dialog-handle'));
		const before = pane.getBoundingClientRect();

		drag(byTestId('drag-dialog-handle'), 30, 20);
		await nextFrame();

		expect(pane.getBoundingClientRect().left - before.left).toBeCloseTo(30, 0);
	});

	it('keeps a drop list inside a draggable dialog working', async () => {
		const { fixture } = await render(DropListInsideDialog);
		await waitFor(() => expect(byTestId('item-a')).toBeTruthy());
		await nextFrame();
		const pane = paneOf(byTestId('item-a'));
		const before = pane.getBoundingClientRect();
		const second = byTestId('item-b').getBoundingClientRect();

		const start = centre(byTestId('item-a'));
		mouse('mousedown', byTestId('item-a'), start.x, start.y);
		for (let step = 1; step <= 6; step++) {
			mouse('mousemove', document, start.x, start.y + ((second.bottom - start.y) * step) / 6);
		}
		mouse('mouseup', document, start.x, second.bottom - 2);
		await waitFor(() => expect(fixture.componentInstance.items).toEqual(['b', 'a']));

		expect(pane.getBoundingClientRect().left).toBe(before.left);
	});

	it('releases its resize observers, its window subscription and its drag when the dialog closes', async () => {
		// Which observer watched which element, and whether it was disconnected.
		const observers = new Map<ResizeObserver, { targets: Element[]; disconnected: boolean }>();
		const NativeResizeObserver = window.ResizeObserver;
		class RecordingResizeObserver extends NativeResizeObserver {
			public override observe(target: Element, options?: ResizeObserverOptions): void {
				const record = observers.get(this) ?? { targets: [], disconnected: false };
				record.targets.push(target);
				observers.set(this, record);
				super.observe(target, options);
			}
			public override disconnect(): void {
				const record = observers.get(this);
				if (record) record.disconnected = true;
				super.disconnect();
			}
		}
		vi.stubGlobal('ResizeObserver', RecordingResizeObserver);
		// The window subscriptions throttled to 10 ms: the directive's own and the one CDK's drag keeps
		// for its boundary.
		let windowSubscriptions = 0;
		let windowReleases = 0;
		const change = ViewportRuler.prototype.change;
		vi.spyOn(ViewportRuler.prototype, 'change').mockImplementation(function (this: ViewportRuler, throttle?: number) {
			if (throttle !== 10) return change.call(this, throttle);
			windowSubscriptions++;
			return change.call(this, throttle).pipe(finalize(() => windowReleases++));
		});
		const dispose = vi.spyOn(DragRef.prototype, 'dispose');

		const area = document.createElement('div');
		area.style.cssText = 'position:fixed;left:0;top:0;width:500px;height:400px';
		document.body.appendChild(area);
		const { fixture } = await openDraggable();
		fixture.componentInstance.boundary.set(area);
		fixture.detectChanges();
		const pane = paneOf(byTestId('content'));
		const paneObservers = [...observers].filter(([, record]) => record.targets.includes(pane));
		expect(paneObservers).toHaveLength(1);
		const boundaryObservers = [...observers].filter(([, record]) => record.targets.includes(area));
		expect(boundaryObservers).toHaveLength(1);
		// CDK's drag subscribes again for the new boundary element and releases the previous subscription.
		expect(windowSubscriptions).toBe(3);
		expect(dispose).not.toHaveBeenCalled();

		fixture.componentInstance.state.set('closed');
		fixture.detectChanges();
		await waitFor(() => expect(document.querySelector('[data-testid="content"]')).toBeNull());

		expect(paneObservers[0][1].disconnected).toBe(true);
		expect(boundaryObservers[0][1].disconnected).toBe(true);
		expect(windowReleases).toBe(3);
		expect(dispose).toHaveBeenCalledTimes(1);
		area.remove();
	});

	it('removes the capture listeners of the handle when the dialog closes', async () => {
		const { fixture } = await openDraggable();
		const removeListener = vi.spyOn(byTestId('handle'), 'removeEventListener');

		fixture.componentInstance.state.set('closed');
		fixture.detectChanges();
		await waitFor(() => expect(document.querySelector('[data-testid="content"]')).toBeNull());

		const captured = removeListener.mock.calls
			.filter(([, , options]) => typeof options === 'object' && options.capture)
			.map(([type]) => type);
		expect(captured).toEqual(expect.arrayContaining(['mousedown', 'touchstart']));
	});

	it('takes a removed handle out of the drag', async () => {
		const withHandles = vi.spyOn(DragRef.prototype, 'withHandles');
		const { fixture } = await openDraggable();
		expect(withHandles.mock.lastCall?.[0]).toEqual([byTestId('handle')]);

		fixture.componentInstance.showHeader.set(false);
		fixture.detectChanges();
		await waitFor(() => expect(document.querySelector('[data-testid="handle"]')).toBeNull());

		await waitFor(() => expect(withHandles.mock.lastCall?.[0]).toEqual([]));
	});
});
