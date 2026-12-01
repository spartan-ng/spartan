import { ChangeDetectionStrategy, Component } from '@angular/core';
import { render, waitFor } from '@testing-library/angular';
import { HlmAlertDialog } from './hlm-alert-dialog';
import { HlmAlertDialogContent } from './hlm-alert-dialog-content';
import { HlmAlertDialogDrag } from './hlm-alert-dialog-drag';
import { HlmAlertDialogDragHandle } from './hlm-alert-dialog-drag-handle';
import { HlmAlertDialogHeader } from './hlm-alert-dialog-header';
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
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-alert-dialog state="open">
			<hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx" hlmAlertDialogDrag style="width: 240px">
				<hlm-alert-dialog-header hlmAlertDialogDragHandle data-testid="handle">
					<h2 hlmAlertDialogTitle>Delete?</h2>
				</hlm-alert-dialog-header>
			</hlm-alert-dialog-content>
		</hlm-alert-dialog>
	`,
})
class DraggableAlertDialogHost {}

const nextFrame = () => new Promise((resolve) => requestAnimationFrame(() => setTimeout(resolve)));

describe('HlmAlertDialogDrag', () => {
	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('moves an alert dialog by its header', async () => {
		await render(DraggableAlertDialogHost);
		await waitFor(() => expect(document.querySelector('[data-testid="handle"]')).toBeTruthy());
		for (let i = 0; i < 3; i++) await nextFrame();
		const handle = document.querySelector<HTMLElement>('[data-testid="handle"]')!;
		const pane = handle.closest<HTMLElement>('.cdk-overlay-pane')!;
		const before = pane.getBoundingClientRect();
		const rect = handle.getBoundingClientRect();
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

		handle.dispatchEvent(new MouseEvent('mousedown', init(rect.left + 5, rect.top + 5, 1)));
		for (let step = 1; step <= 4; step++) {
			document.dispatchEvent(new MouseEvent('mousemove', init(rect.left + 5 + step * 5, rect.top + 5 + step * 4, 1)));
		}
		document.dispatchEvent(new MouseEvent('mouseup', init(rect.left + 25, rect.top + 21, 0)));
		await nextFrame();

		const after = pane.getBoundingClientRect();
		expect(after.left - before.left).toBeCloseTo(20, 0);
		expect(after.top - before.top).toBeCloseTo(16, 0);
		expect(handle.getAttribute('data-slot')).toBe('alert-dialog-drag-handle');
	});
});
