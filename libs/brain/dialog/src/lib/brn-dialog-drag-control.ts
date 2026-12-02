/**
 * The channel between `BrnDialogDrag` and the directives that work for it (the handle and the move
 * button). Internal: not exported from the package entry point.
 */
export interface BrnDialogDragControl {
	/**
	 * Whether the dialog cannot move: the `brnDialogDragDisabled` input is set, or the overlay does not
	 * place the dialog with its global position strategy.
	 */
	disabled(): boolean;
	/** Pixels per arrow key. */
	step(): number;
	/** Moves the dialog by (dx, dy), kept inside the boundary, and emits `moved`. */
	moveBy(dx: number, dy: number): void;
	/** Centres the dialog and emits `moved`. */
	recentre(): void;
	/** A handle appeared or went away; the dialog moves by the pointer only while it has a handle. */
	addHandle(handle: HTMLElement): void;
	removeHandle(handle: HTMLElement): void;
	/** Lets a press on the handle start a move (false: the press is on a control inside the handle). */
	setHandleEnabled(handle: HTMLElement, enabled: boolean): void;
}

const controls = new WeakMap<object, BrnDialogDragControl>();

export function registerBrnDialogDragControl(drag: object, control: BrnDialogDragControl): void {
	controls.set(drag, control);
}

export function brnDialogDragControl(drag: object | null): BrnDialogDragControl | null {
	return drag ? (controls.get(drag) ?? null) : null;
}
