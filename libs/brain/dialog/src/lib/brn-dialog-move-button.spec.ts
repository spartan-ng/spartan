import type { NumberInput } from '@angular/cdk/coercion';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { render, waitFor } from '@testing-library/angular';
import { BrnDialog } from './brn-dialog';
import { BrnDialogContent } from './brn-dialog-content';
import { BrnDialogDrag, type BrnDialogDragPosition } from './brn-dialog-drag';
import { BrnDialogDragHandle } from './brn-dialog-drag-handle';
import { BrnDialogMoveButton } from './brn-dialog-move-button';

@Component({
	imports: [BrnDialog, BrnDialogContent, BrnDialogDrag, BrnDialogDragHandle, BrnDialogMoveButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog state="open">
			<ng-template brnDialogContent>
				<section
					brnDialogDrag
					[keyboardStep]="step()"
					[brnDialogDragDisabled]="disabled()"
					(moved)="moves.push($event)"
					data-testid="content"
					style="display:block;width:200px;height:120px"
				>
					<header brnDialogDragHandle>Title</header>
					<input data-testid="field" />
					<button brnDialogMoveButton data-testid="move">Move</button>
				</section>
			</ng-template>
		</div>
	`,
})
class DialogWithMoveButton {
	public readonly step = signal<NumberInput>(10);
	public readonly disabled = signal(false);
	public readonly moves: BrnDialogDragPosition[] = [];
}

@Component({
	imports: [BrnDialog, BrnDialogContent, BrnDialogDragHandle, BrnDialogMoveButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog state="open">
			<ng-template brnDialogContent>
				<section data-testid="content" style="display:block;width:200px;height:120px">
					<header brnDialogDragHandle data-testid="handle">Title</header>
					<button brnDialogMoveButton data-testid="move">Move</button>
				</section>
			</ng-template>
		</div>
	`,
})
class DialogWithoutDrag {}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

function byTestId(id: string): HTMLElement {
	return document.querySelector<HTMLElement>(`[data-testid="${id}"]`)!;
}

function pane(): HTMLElement {
	return byTestId('content').closest<HTMLElement>('.cdk-overlay-pane')!;
}

function press(key: string, shiftKey = false): KeyboardEvent {
	const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
	byTestId('move').dispatchEvent(event);
	return event;
}

async function open() {
	const view = await render(DialogWithMoveButton);
	await waitFor(() => expect(byTestId('move')).toBeTruthy());
	for (let i = 0; i < 3; i++) await nextFrame();
	return view;
}

describe('BrnDialogMoveButton', () => {
	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('leaves the initial focus on the first field, before the move button', async () => {
		await open();
		await waitFor(() => expect(document.activeElement).toBe(byTestId('field')));
	});

	it('is a plain button that announces no shortcut', async () => {
		await open();
		expect(byTestId('move').getAttribute('type')).toBe('button');
		expect(byTestId('move').hasAttribute('aria-keyshortcuts')).toBe(false);
	});

	it('moves the dialog by keyboardStep with the arrow keys, and five times as far with Shift', async () => {
		const { fixture } = await open();
		const centred = pane().getBoundingClientRect();

		expect(press('ArrowRight').defaultPrevented).toBe(true);
		press('ArrowDown');
		expect(pane().getBoundingClientRect().left - centred.left).toBeCloseTo(10, 0);
		expect(pane().getBoundingClientRect().top - centred.top).toBeCloseTo(10, 0);

		press('ArrowLeft', true);
		press('ArrowUp', true);
		expect(pane().getBoundingClientRect().left - centred.left).toBeCloseTo(-40, 0);
		expect(pane().getBoundingClientRect().top - centred.top).toBeCloseTo(-40, 0);
		expect(fixture.componentInstance.moves).toEqual([
			{ x: 10, y: 0 },
			{ x: 10, y: 10 },
			{ x: -40, y: 10 },
			{ x: -40, y: -40 },
		]);
	});

	it('uses the keyboardStep input', async () => {
		const { fixture } = await open();
		fixture.componentInstance.step.set(3);
		fixture.detectChanges();
		const centred = pane().getBoundingClientRect();

		press('ArrowRight');

		expect(pane().getBoundingClientRect().left - centred.left).toBeCloseTo(3, 0);
	});

	it('falls back to 10 pixels when keyboardStep is unset or not a number', async () => {
		const { fixture } = await open();
		for (const step of [undefined, null, 'abc']) {
			fixture.componentInstance.step.set(step);
			fixture.detectChanges();
			const before = pane().getBoundingClientRect();

			press('ArrowRight');

			expect(pane().getBoundingClientRect().left - before.left).toBeCloseTo(10, 0);
		}
		expect(fixture.componentInstance.moves.every(({ x, y }) => Number.isFinite(x) && Number.isFinite(y))).toBe(true);
	});

	it('centres the dialog with Home', async () => {
		await open();
		const centred = pane().getBoundingClientRect();
		press('ArrowRight', true);
		press('ArrowDown', true);

		expect(press('Home').defaultPrevented).toBe(true);

		expect(pane().getBoundingClientRect().left).toBeCloseTo(centred.left, 0);
		expect(pane().getBoundingClientRect().top).toBeCloseTo(centred.top, 0);
	});

	it('keeps the dialog inside the viewport', async () => {
		await open();
		for (let i = 0; i < 40; i++) press('ArrowLeft', true);
		for (let i = 0; i < 40; i++) press('ArrowUp', true);

		expect(pane().getBoundingClientRect().left).toBeCloseTo(0, 0);
		expect(pane().getBoundingClientRect().top).toBeCloseTo(0, 0);
	});

	it('does not move while moving is turned off, and leaves the keys to the page', async () => {
		const { fixture } = await open();
		fixture.componentInstance.disabled.set(true);
		fixture.detectChanges();
		const centred = pane().getBoundingClientRect();

		expect(press('ArrowRight').defaultPrevented).toBe(false);
		expect(press('Home').defaultPrevented).toBe(false);

		expect(pane().getBoundingClientRect().left).toBe(centred.left);
		expect(fixture.componentInstance.moves).toEqual([]);
		expect(byTestId('move').getAttribute('aria-disabled')).toBe('true');

		fixture.componentInstance.disabled.set(false);
		fixture.detectChanges();
		expect(press('ArrowRight').defaultPrevented).toBe(true);
		expect(press('Home').defaultPrevented).toBe(true);
	});

	it('marks the button and the handle disabled in a dialog without brnDialogDrag', async () => {
		await render(DialogWithoutDrag);
		await waitFor(() => expect(byTestId('move')).toBeTruthy());

		expect(byTestId('move').getAttribute('aria-disabled')).toBe('true');
		expect(byTestId('handle').hasAttribute('data-disabled')).toBe(true);
	});

	it('leaves Tab alone and lets Escape close the dialog', async () => {
		await open();
		byTestId('move').focus();

		expect(press('Tab').defaultPrevented).toBe(false);
		press('Escape');

		await waitFor(() => expect(document.querySelector('[data-testid="content"]')).toBeNull());
	});

	it('leaves arrow keys with Alt, Ctrl or Meta to the page', async () => {
		const { fixture } = await open();
		const centred = pane().getBoundingClientRect();

		for (const modifier of ['altKey', 'ctrlKey', 'metaKey']) {
			const event = new KeyboardEvent('keydown', {
				key: 'ArrowRight',
				[modifier]: true,
				bubbles: true,
				cancelable: true,
			});
			byTestId('move').dispatchEvent(event);
			expect(event.defaultPrevented).toBe(false);
		}

		expect(pane().getBoundingClientRect().left).toBe(centred.left);
		expect(fixture.componentInstance.moves).toEqual([]);
	});
});
