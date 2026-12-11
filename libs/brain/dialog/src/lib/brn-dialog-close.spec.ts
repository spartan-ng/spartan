import { ChangeDetectionStrategy, Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { BrnDialog } from './brn-dialog';
import { BrnDialogClose } from './brn-dialog-close';
import { BrnDialogContent } from './brn-dialog-content';

@Component({
	imports: [BrnDialog, BrnDialogContent, BrnDialogClose],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div brnDialog state="open">
			<ng-template brnDialogContent>
				<form (submit)="submitted = submitted + 1; $event.preventDefault()">
					<button brnDialogClose data-testid="close">Cancel</button>
					<button brnDialogClose type="submit" data-testid="submit-close">Save</button>
				</form>
			</ng-template>
		</div>
	`,
})
class DialogWithFormHost {
	public submitted = 0;
}

describe('BrnDialogClose', () => {
	it('is type="button" so it does not submit an enclosing form', async () => {
		const { fixture } = await render(DialogWithFormHost);

		const close = await screen.findByTestId('close');
		expect(close.getAttribute('type')).toBe('button');

		close.click();
		expect(fixture.componentInstance.submitted).toBe(0);
	});

	it('keeps a type set on the element', async () => {
		await render(DialogWithFormHost);

		const submitClose = await screen.findByTestId('submit-close');
		expect(submitClose.getAttribute('type')).toBe('submit');
	});
});
