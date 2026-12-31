import { BrnDialog } from './lib/brn-dialog';
import { BrnDialogClose } from './lib/brn-dialog-close';
import { BrnDialogContent } from './lib/brn-dialog-content';
import { BrnDialogDescription } from './lib/brn-dialog-description';
import { BrnDialogDrag } from './lib/brn-dialog-drag';
import { BrnDialogDragHandle } from './lib/brn-dialog-drag-handle';
import { BrnDialogMoveButton } from './lib/brn-dialog-move-button';
import { BrnDialogOverlay } from './lib/brn-dialog-overlay';
import { BrnDialogTitle } from './lib/brn-dialog-title';
import { BrnDialogTrigger } from './lib/brn-dialog-trigger';

export * from './lib/brn-dialog';
export * from './lib/brn-dialog-close';
export * from './lib/brn-dialog-content';
export * from './lib/brn-dialog-description';
export * from './lib/brn-dialog-drag';
export * from './lib/brn-dialog-drag-handle';
export * from './lib/brn-dialog-move-button';
export * from './lib/brn-dialog-options';
export * from './lib/brn-dialog-overlay';
export * from './lib/brn-dialog-ref';
export * from './lib/brn-dialog-state';
export * from './lib/brn-dialog-title';
export * from './lib/brn-dialog-token';
export * from './lib/brn-dialog-trigger';
export * from './lib/brn-dialog-utils';
export * from './lib/brn-dialog.service';

export const BrnDialogImports = [
	BrnDialog,
	BrnDialogOverlay,
	BrnDialogTrigger,
	BrnDialogClose,
	BrnDialogContent,
	BrnDialogTitle,
	BrnDialogDescription,
	BrnDialogDrag,
	BrnDialogDragHandle,
	BrnDialogMoveButton,
] as const;
