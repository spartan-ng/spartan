import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
	selector: 'spartan-alert-dialog-draggable',
	imports: [HlmAlertDialogImports, HlmButtonImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-alert-dialog>
			<button hlmAlertDialogTrigger hlmBtn variant="outline">Show Dialog</button>
			<hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx" hlmAlertDialogDrag>
				<hlm-alert-dialog-header hlmAlertDialogDragHandle>
					<h2 hlmAlertDialogTitle>Are you absolutely sure?</h2>
					<p hlmAlertDialogDescription>
						Drag this dialog by its header, or focus the move button and use the arrow keys.
					</p>
				</hlm-alert-dialog-header>
				<hlm-alert-dialog-footer>
					<button hlmAlertDialogCancel>Cancel</button>
					<button hlmAlertDialogAction>Continue</button>
					<button hlmBtn variant="ghost" hlmAlertDialogMoveButton aria-describedby="alert-dialog-move-hint">
						Move
					</button>
					<span class="sr-only" id="alert-dialog-move-hint">
						Use the arrow keys to move the dialog. Home centres it.
					</span>
				</hlm-alert-dialog-footer>
			</hlm-alert-dialog-content>
		</hlm-alert-dialog>
	`,
})
export class AlertDialogDraggable {}
