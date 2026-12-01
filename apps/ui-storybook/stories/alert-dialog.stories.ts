import { HlmAlertDialog, HlmAlertDialogImports } from '@spartan-ng/helm/alert-dialog';
import { HlmButton } from '@spartan-ng/helm/button';
import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';

const meta: Meta<HlmAlertDialog> = {
	title: 'Alert Dialog',
	component: HlmAlertDialog,
	tags: ['autodocs'],
	args: {},
	argTypes: {},
	decorators: [
		moduleMetadata({
			imports: [HlmAlertDialogImports, HlmButton],
		}),
	],
};

export default meta;
type Story = StoryObj<HlmAlertDialog>;

export const Default: Story = {
	render: () => ({
		template: `
    <hlm-alert-dialog>
      <button id="delete-account" variant="outline" hlmAlertDialogTrigger hlmBtn>Delete Account</button>
      <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx">
           <hlm-alert-dialog-header>
            <h2 hlmAlertDialogTitle>Are you absolutely sure?</h2>
            <p hlmAlertDialogDescription>
            This action cannot be undone. This will permanently delete your
            account and remove your data from our servers.
            </p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button hlmAlertDialogCancel (click)="ctx.close()">Cancel</button>
            <button hlmAlertDialogAction type="submit">Delete account</button>
          </hlm-alert-dialog-footer>
      </hlm-alert-dialog-content>
    </hlm-alert-dialog>
    `,
	}),
};

export const Draggable: Story = {
	render: () => ({
		template: `
    <hlm-alert-dialog>
      <button variant="outline" hlmAlertDialogTrigger hlmBtn>Delete Account</button>
      <hlm-alert-dialog-content *hlmAlertDialogPortal="let ctx" hlmAlertDialogDrag>
          <hlm-alert-dialog-header hlmAlertDialogDragHandle>
            <h2 hlmAlertDialogTitle>Are you absolutely sure?</h2>
            <p hlmAlertDialogDescription>
            Drag this dialog by its header, or focus the move button and use the arrow keys.
            </p>
          </hlm-alert-dialog-header>
          <hlm-alert-dialog-footer>
            <button hlmAlertDialogCancel (click)="ctx.close()">Cancel</button>
            <button hlmAlertDialogAction type="submit">Delete account</button>
            <button hlmBtn variant="ghost" hlmAlertDialogMoveButton aria-describedby="alert-dialog-move-hint">Move</button>
            <span class="sr-only" id="alert-dialog-move-hint">Use the arrow keys to move the dialog. Home centres it.</span>
          </hlm-alert-dialog-footer>
      </hlm-alert-dialog-content>
    </hlm-alert-dialog>
    `,
	}),
};
