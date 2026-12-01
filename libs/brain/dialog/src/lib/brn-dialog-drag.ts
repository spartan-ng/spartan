import type { BooleanInput, NumberInput } from '@angular/cdk/coercion';
import { CdkDrag } from '@angular/cdk/drag-drop';
import { ViewportRuler } from '@angular/cdk/scrolling';
import {
	afterNextRender,
	booleanAttribute,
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
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

/** The area a draggable dialog stays inside. `'viewport'` is the overlay container, which covers the window. */
export type BrnDialogDragBoundary = 'viewport' | string | ElementRef<HTMLElement> | HTMLElement;

/** Offset of a moved dialog from its centred position, in pixels. */
export interface BrnDialogDragPosition {
	x: number;
	y: number;
}

/** The element that is moved: the CDK overlay pane that holds the dialog. */
const PANE_SELECTOR = '.cdk-overlay-pane';
/** The full-window element every overlay pane lives in. */
const VIEWPORT_SELECTOR = '.cdk-overlay-container';

/**
 * Makes the dialog movable by the pointer. Put it on the dialog content; the dialog moves by the
 * elements marked with `brnDialogDragHandle`. The moved element is the dialog's overlay pane, so
 * the content's open and close animations, the focus trap, Escape and scroll blocking are unchanged.
 * Every opening starts centred: the position is not kept between openings.
 */
@Directive({
	selector: '[brnDialogDrag]',
	exportAs: 'brnDialogDrag',
	hostDirectives: [CdkDrag],
	host: {
		'[attr.data-moving]': '_moving() ? "" : null',
	},
})
export class BrnDialogDrag {
	private readonly _cdkDrag = inject(CdkDrag);
	private readonly _element = inject<ElementRef<HTMLElement>>(ElementRef);
	private readonly _zone = inject(NgZone);

	/** Turns moving off without removing the directive. */
	public readonly brnDialogDragDisabled = input<boolean, BooleanInput>(false, { transform: booleanAttribute });

	/** The area the dialog stays inside while it moves, on window resize and when its content grows. */
	public readonly boundary = input<BrnDialogDragBoundary>('viewport');

	/** Pixels per arrow key on the move button; Shift moves five times as far. */
	public readonly keyboardStep = input<number, NumberInput>(10, { transform: numberAttribute });

	/**
	 * Emits the offset from the centred position when a pointer move ends, after each key on the move
	 * button, and `{ x: 0, y: 0 }` after a double click or Home recentres the dialog.
	 */
	public readonly moved = output<BrnDialogDragPosition>();

	protected readonly _moving = signal(false);
	private _resizeObserver: ResizeObserver | null = null;

	constructor() {
		this._cdkDrag.rootElementSelector = PANE_SELECTOR;

		effect(() => {
			const disabled = this.brnDialogDragDisabled();
			untracked(() => (this._cdkDrag.disabled = disabled));
		});
		effect(() => {
			const boundary = this.boundary();
			untracked(() => {
				this._cdkDrag.boundaryElement = boundary === 'viewport' ? VIEWPORT_SELECTOR : boundary;
				this._observeSizes();
			});
		});

		this._cdkDrag.started.pipe(takeUntilDestroyed()).subscribe(() => this._moving.set(true));
		this._cdkDrag.ended.pipe(takeUntilDestroyed()).subscribe(() => {
			this._moving.set(false);
			this.moved.emit(this.position());
		});

		const destroyRef = inject(DestroyRef);
		const viewportRuler = inject(ViewportRuler);
		afterNextRender(() => {
			const pane = this._pane();
			if (!pane) return;

			this._zone.runOutsideAngular(() => {
				// The content grows or shrinks, or the boundary changes size with the window.
				this._resizeObserver = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.contain());
				this._observeSizes();

				// CDK re-checks its boundary on viewport changes too, but it recentres a pane larger than
				// the boundary. Run after it, so such a pane keeps its header inside instead.
				const viewportChange = viewportRuler.change(10).subscribe(() => requestAnimationFrame(() => this.contain()));

				destroyRef.onDestroy(() => {
					this._resizeObserver?.disconnect();
					viewportChange.unsubscribe();
				});
			});
		});
	}

	/** The current offset from the centred position. */
	public position(): BrnDialogDragPosition {
		const { x, y } = this._cdkDrag.getFreeDragPosition();
		return { x, y };
	}

	/** Puts the dialog back in the centre. */
	public reset(): void {
		this._cdkDrag.reset();
		this.contain();
	}

	/** Moves the dialog to an offset from the centred position, kept inside the boundary. */
	public moveTo(position: BrnDialogDragPosition): void {
		this._cdkDrag.setFreeDragPosition({ x: position.x, y: position.y });
		this.contain();
	}

	/**
	 * Moves the dialog back inside its boundary. A dialog larger than the boundary keeps its top
	 * start corner (where the header is) inside, so the handle stays within reach.
	 */
	public contain(): void {
		const pane = this._pane();
		const boundary = this._boundaryElement();
		if (!pane || !boundary || this._cdkDrag._dragRef.isDragging()) return;

		const paneRect = pane.getBoundingClientRect();
		const boundaryRect = boundary.getBoundingClientRect();
		if (!paneRect.width || !paneRect.height || !boundaryRect.width || !boundaryRect.height) return;

		const rtl = getComputedStyle(pane).direction === 'rtl';
		const dx = containAxis(paneRect.left, paneRect.right, boundaryRect.left, boundaryRect.right, rtl);
		const dy = containAxis(paneRect.top, paneRect.bottom, boundaryRect.top, boundaryRect.bottom, false);
		if (!dx && !dy) return;

		const { x, y } = this._cdkDrag.getFreeDragPosition();
		this._cdkDrag.setFreeDragPosition({ x: x + dx, y: y + dy });
	}

	/** Whether moving is turned off. */
	public isDisabled(): boolean {
		return this._cdkDrag.disabled;
	}

	/** Moves the dialog by (dx, dy) pixels, kept inside the boundary, and tells the listeners. */
	public _moveBy(dx: number, dy: number): void {
		if (this.isDisabled()) return;
		const { x, y } = this.position();
		this.moveTo({ x: x + dx, y: y + dy });
		this.moved.emit(this.position());
	}

	/** Recentres the dialog after a double click on a handle or Home on the move button, and tells the listeners. */
	public _recentre(): void {
		if (this.isDisabled()) return;
		this.reset();
		this.moved.emit(this.position());
	}

	private _observeSizes(): void {
		const observer = this._resizeObserver;
		const pane = this._pane();
		if (!observer || !pane) return;
		observer.disconnect();
		observer.observe(pane);
		const boundary = this._boundaryElement();
		if (boundary) observer.observe(boundary);
	}

	private _pane(): HTMLElement | null {
		return this._element.nativeElement.closest<HTMLElement>(PANE_SELECTOR);
	}

	private _boundaryElement(): HTMLElement | null {
		const boundary = this.boundary();
		if (boundary === 'viewport') return this._element.nativeElement.closest<HTMLElement>(VIEWPORT_SELECTOR);
		if (typeof boundary === 'string') return this._element.nativeElement.closest<HTMLElement>(boundary);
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
