import type { BooleanInput, NumberInput } from '@angular/cdk/coercion';
import { DragDrop, type DragRef } from '@angular/cdk/drag-drop';
import { ViewportRuler } from '@angular/cdk/scrolling';
import {
	afterNextRender,
	booleanAttribute,
	computed,
	DestroyRef,
	Directive,
	effect,
	ElementRef,
	inject,
	input,
	NgZone,
	numberAttribute,
	output,
	signal,
	untracked,
} from '@angular/core';
import { merge, Observable } from 'rxjs';
import { debounceTime } from 'rxjs/operators';
import { registerBrnDialogDragControl } from './brn-dialog-drag-control';
import { BrnDialogRef } from './brn-dialog-ref';

/**
 * The area a draggable dialog stays inside: `'viewport'` (the overlay container, which covers the
 * window) or an element of the page.
 */
export type BrnDialogDragBoundary = 'viewport' | ElementRef<HTMLElement> | HTMLElement;

/** Offset of a moved dialog from its centred position, in pixels. */
export interface BrnDialogDragPosition {
	x: number;
	y: number;
}

/** The element that is moved: the CDK overlay pane that holds the dialog. */
const PANE_SELECTOR = '.cdk-overlay-pane';
/** The full-window element every overlay pane lives in. */
const VIEWPORT_SELECTOR = '.cdk-overlay-container';
/** Pixels per arrow key when `keyboardStep` is not set or is not a number. */
const DEFAULT_KEYBOARD_STEP = 10;
/** The wrapper of a pane placed by the overlay's global position strategy (the default, centred one). */
const GLOBAL_WRAPPER_CLASS = 'cdk-global-overlay-wrapper';

/**
 * Makes the dialog movable by the pointer. Put it on the dialog content; the dialog moves by the
 * elements marked with `brnDialogDragHandle`. The moved element is the dialog's overlay pane, so
 * the content's open and close animations, the focus trap, Escape and scroll blocking are unchanged.
 * Every opening starts centred: the position is not kept between openings. A handle and a move button
 * work only for the `brnDialogDrag` of their own dialog, not for one of a dialog around it.
 *
 * Only a dialog the overlay places with its global position strategy moves: the default, centred
 * dialog, also with `attachTo` when `attachPositions` is empty. A dialog placed by a connected
 * strategy (`attachTo` with `attachPositions`, or a `positionStrategy` that is not global) stays where
 * the overlay puts it: moving is off for it, because the overlay places it again on every resize and
 * scroll.
 */
@Directive({
	selector: '[brnDialogDrag]',
	exportAs: 'brnDialogDrag',
	host: {
		'[attr.data-moving]': '_moving() ? "" : null',
	},
})
export class BrnDialogDrag {
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly _zone = inject(NgZone);

	/** Turns moving off without removing the directive. `reset()` still centres the dialog. */
	public readonly brnDialogDragDisabled = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

	/**
	 * The area the dialog stays inside while it moves, on window resize, when its content grows and when
	 * the boundary element changes size.
	 */
	public readonly boundary = input<BrnDialogDragBoundary>('viewport');

	/** Pixels per arrow key on the move button; Shift moves five times as far. */
	public readonly keyboardStep = input<number, NumberInput>(DEFAULT_KEYBOARD_STEP, {
		transform: (value) => numberAttribute(value, DEFAULT_KEYBOARD_STEP),
	});

	/**
	 * Emits the offset from the centred position when a pointer move ends, after each key on the move
	 * button, and `{ x: 0, y: 0 }` after a double click or Home recentres the dialog.
	 */
	public readonly moved = output<BrnDialogDragPosition>();

	protected readonly _moving = signal(false);
	/** The pane is not placed by the overlay's global position strategy. */
	private readonly _notGlobal = signal(false);
	private readonly _disabled = computed(() => this.brnDialogDragDisabled() || this._notGlobal());
	private readonly _handles = signal<readonly HTMLElement[]>([]);
	/** Created on the pane after the first render, through CDK's public `DragDrop` service. */
	private _dragRef: DragRef | null = null;
	/** Watches the pane and the boundary element, while the dialog is open. */
	private _resizeObserver: ResizeObserver | null = null;
	private _observedBoundary: HTMLElement | null = null;
	private readonly _dragDrop = inject(DragDrop);

	constructor() {
		const dialogRef = inject(BrnDialogRef, { optional: true });
		registerBrnDialogDragControl(this, dialogRef, {
			disabled: () => this._disabled(),
			step: () => this.keyboardStep(),
			moveBy: (dx, dy) => this._moveBy(dx, dy),
			recentre: () => this._recentre(),
			addHandle: (handle) => this._handles.update((handles) => [...handles, handle]),
			removeHandle: (handle) => this._handles.update((handles) => handles.filter((h) => h !== handle)),
			setHandleEnabled: (handle, enabled) =>
				enabled ? this._dragRef?.enableHandle(handle) : this._dragRef?.disableHandle(handle),
		});

		const destroyRef = inject(DestroyRef);
		const viewportRuler = inject(ViewportRuler);
		afterNextRender(() => {
			const pane = this._pane();
			if (!pane) return;
			// A connected position strategy writes the pane's transform on every resize and scroll,
			// which would throw a moved dialog back: a pane not placed globally gets no drag.
			if (!pane.parentElement?.classList.contains(GLOBAL_WRAPPER_CLASS)) {
				this._notGlobal.set(true);
				return;
			}

			// A drag of its own on the pane, not CdkDrag: CdkDrag would join a drop list or a draggable
			// around the place the dialog is declared.
			const dragRef = this._zone.runOutsideAngular(() => this._dragDrop.createDrag(pane));
			this._dragRef = dragRef;
			dragRef.started.subscribe(() => this._zone.run(() => this._moving.set(true)));
			dragRef.ended.subscribe(() =>
				this._zone.run(() => {
					this._moving.set(false);
					// The boundary or the pane may have changed size during the move, when containment waits.
					this._contain();
					this.moved.emit(this._position());
				}),
			);
			this._sync();

			this._zone.runOutsideAngular(() => {
				// The content grows or shrinks, or the boundary element changes size.
				const contentResize = new Observable<void>((subscriber) => {
					if (typeof ResizeObserver === 'undefined') return undefined;
					const observer = new ResizeObserver(() => subscriber.next());
					// Containment measures the border box, so a padding or a border that changes counts too.
					observer.observe(pane, { box: 'border-box' });
					this._resizeObserver = observer;
					this._observeBoundary();
					return () => {
						observer.disconnect();
						this._resizeObserver = null;
						this._observedBoundary = null;
					};
				});
				// The window changes size. The debounce lets CDK's own check run first.
				const windowResize = viewportRuler.change(10).pipe(debounceTime(0));
				const subscription = merge(contentResize, windowResize).subscribe(() => this._contain());

				destroyRef.onDestroy(() => {
					subscription.unsubscribe();
					// A disposed drag has no element left: `reset()` after closing must not reach it.
					this._dragRef = null;
					dragRef.dispose();
				});
			});
		});

		effect(() => {
			this.brnDialogDragDisabled();
			this._handles();
			this.boundary();
			untracked(() => {
				this._sync();
				this._observeBoundary();
			});
		});

		// A dialog opened again during its exit keeps this content and this directive: start it centred
		// as any opening, without emitting, like reset(). The state changes synchronously on close() and
		// reopen(), so a reopening in the same task is not missed.
		let closing = false;
		const stateChanges = dialogRef?.stateChanged$.subscribe((state) => {
			if (state === 'open' && closing) this.reset();
			closing = state === 'closed';
		});
		destroyRef.onDestroy(() => stateChanges?.unsubscribe());
	}

	/** Puts the dialog back in the centre, also while moving is turned off. */
	public reset(): void {
		this._dragRef?.reset();
		this._contain();
	}

	private _sync(): void {
		const dragRef = this._dragRef;
		if (!dragRef) return;
		const handles = this._handles();
		dragRef.withHandles([...handles]);
		// Without a handle CDK would move the dialog by a press anywhere in it, fields included.
		dragRef.disabled = this.brnDialogDragDisabled() || handles.length === 0;
		dragRef.withBoundaryElement(this._boundaryElement());
		this._contain();
	}

	/** Observes the current boundary element (none for `'viewport'`) instead of the previous one. */
	private _observeBoundary(): void {
		const observer = this._resizeObserver;
		if (!observer) return;
		const boundary = this.boundary() === 'viewport' ? null : this._boundaryElement();
		if (boundary === this._observedBoundary) return;
		if (this._observedBoundary) observer.unobserve(this._observedBoundary);
		if (boundary) observer.observe(boundary, { box: 'border-box' });
		this._observedBoundary = boundary;
	}

	private _position(): BrnDialogDragPosition {
		const { x, y } = this._dragRef?.getFreeDragPosition() ?? { x: 0, y: 0 };
		return { x, y };
	}

	private _moveBy(dx: number, dy: number): void {
		if (this._disabled() || !this._dragRef) return;
		const { x, y } = this._position();
		this._dragRef.setFreeDragPosition({ x: x + dx, y: y + dy });
		this._contain();
		this.moved.emit(this._position());
	}

	private _recentre(): void {
		if (this._disabled()) return;
		this.reset();
		this.moved.emit(this._position());
	}

	/**
	 * Moves the dialog back inside its boundary. A dialog larger than the boundary keeps its top
	 * start corner (where the header is) inside, so the handle stays within reach.
	 */
	private _contain(): void {
		const dragRef = this._dragRef;
		const pane = this._pane();
		const boundary = this._boundaryElement();
		if (!dragRef || !pane || !boundary || this._moving()) return;

		const paneRect = pane.getBoundingClientRect();
		const boundaryRect = boundary.getBoundingClientRect();
		if (!paneRect.width || !paneRect.height || !boundaryRect.width || !boundaryRect.height) return;

		const rtl = getComputedStyle(pane).direction === 'rtl';
		const dx = containAxis(paneRect.left, paneRect.right, boundaryRect.left, boundaryRect.right, rtl);
		const dy = containAxis(paneRect.top, paneRect.bottom, boundaryRect.top, boundaryRect.bottom, false);
		if (!dx && !dy) return;

		const { x, y } = dragRef.getFreeDragPosition();
		dragRef.setFreeDragPosition({ x: x + dx, y: y + dy });
	}

	private _pane(): HTMLElement | null {
		return this._element.nativeElement.closest<HTMLElement>(PANE_SELECTOR);
	}

	private _boundaryElement(): HTMLElement | null {
		const boundary = this.boundary();
		if (boundary === 'viewport') return this._element.nativeElement.closest<HTMLElement>(VIEWPORT_SELECTOR);
		return boundary instanceof ElementRef ? boundary.nativeElement : boundary;
	}
}

/**
 * The shift along one axis that brings [start, end] inside [min, max]. When the element is larger
 * than the boundary, its leading edge (`start`, or `end` when `fromEnd`) is aligned with the boundary.
 */
function containAxis(start: number, end: number, min: number, max: number, fromEnd: boolean): number {
	if (end - start > max - min) return fromEnd ? max - end : min - start;
	if (start < min) return min - start;
	if (end > max) return max - end;
	return 0;
}
