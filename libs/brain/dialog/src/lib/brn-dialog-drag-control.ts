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

const controls = new WeakMap<object, { dialog: object | null; control: BrnDialogDragControl }>();

/** `dialog` is the `BrnDialogRef` the drag injects: the dialog it moves. */
export function registerBrnDialogDragControl(drag: object, dialog: object | null, control: BrnDialogDragControl): void {
	controls.set(drag, { dialog, control });
}

/**
 * The control of `drag` for a handle or a move button of `dialog`, or null. A dialog declared inside
 * another dialog's content inherits the outer `BrnDialogDrag` through injection; its controls get no
 * control from it, because the two inject different `BrnDialogRef`s.
 */
export function brnDialogDragControl(drag: object | null, dialog: object | null): BrnDialogDragControl | null {
	const entry = drag ? controls.get(drag) : undefined;
	return entry && entry.dialog === dialog ? entry.control : null;
}
