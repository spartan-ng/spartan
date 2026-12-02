import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmDialogImports } from '@spartan-ng/helm/dialog';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmInputImports } from '@spartan-ng/helm/input';

@Component({
	selector: 'spartan-dialog-draggable',
	imports: [HlmDialogImports, HlmFieldImports, HlmInputImports, HlmButtonImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-dialog>
			<button hlmDialogTrigger hlmBtn variant="outline">Edit profile</button>
			<hlm-dialog-content *hlmDialogPortal="let ctx" hlmDialogDrag class="sm:max-w-sm">
				<hlm-dialog-header hlmDialogDragHandle>
					<h3 hlmDialogTitle>Edit profile</h3>
					<p hlmDialogDescription>Drag the dialog by its header, or focus the move button and use the arrow keys.</p>
				</hlm-dialog-header>
				<hlm-field-group>
					<hlm-field>
						<label hlmFieldLabel for="draggable-name">Name</label>
						<input hlmInput id="draggable-name" value="Pedro Duarte" />
					</hlm-field>
					<hlm-field>
						<label hlmFieldLabel for="draggable-username">Username</label>
						<input hlmInput id="draggable-username" value="@peduarte" />
					</hlm-field>
				</hlm-field-group>
				<hlm-dialog-footer>
					<button hlmBtn variant="ghost" hlmDialogMoveButton aria-describedby="dialog-move-hint">Move</button>
					<span class="sr-only" id="dialog-move-hint">Use the arrow keys to move the dialog. Home centres it.</span>
					<button hlmBtn variant="outline" hlmDialogClose>Cancel</button>
					<button hlmBtn type="submit">Save changes</button>
				</hlm-dialog-footer>
			</hlm-dialog-content>
		</hlm-dialog>
	`,
})
export class DialogDraggable {}
