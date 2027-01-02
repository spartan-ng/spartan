import { Directive, inject } from '@angular/core';
import { BrnDialogRef } from './brn-dialog-ref';

@Directive({
	selector: 'button[brnDialogClose]',
	exportAs: 'brnDialogClose',
	host: {
		// A button defaults to `type="submit"`, so a close button inside a form would submit it.
		type: 'button',
		'(click)': 'close()',
	},
})
export class BrnDialogClose {
	private readonly _brnDialogRef = inject(BrnDialogRef);

	public close(): void {
		this._brnDialogRef.close();
	}
}
