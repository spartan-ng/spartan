import type { BooleanInput } from '@angular/cdk/coercion';
import type { ComponentType } from '@angular/cdk/portal';
import { NgComponentOutlet } from '@angular/common';
import { booleanAttribute, ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideMove, lucideX } from '@ng-icons/lucide';
import { BrnDialogDrag, BrnDialogMoveButton, BrnDialogRef, injectBrnDialogContext } from '@spartan-ng/brain/dialog';
import { HlmButton } from '@spartan-ng/helm/button';

import { classes } from '@spartan-ng/helm/utils';
import { HlmDialogClose } from './hlm-dialog-close';

type HlmDialogContentContext = {
	$component?: ComponentType<unknown>;
	$dynamicComponentClass?: string;
	$showCloseButton?: boolean;
	$closeLabel?: string;
};

let nextMoveDescriptionId = 0;

@Component({
	selector: 'hlm-dialog-content',
	exportAs: 'hlmDialogContent',
	imports: [NgComponentOutlet, HlmButton, HlmDialogClose, BrnDialogMoveButton, NgIcon],
	providers: [provideIcons({ lucideX, lucideMove })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		'data-slot': 'dialog-content',
		'[attr.data-state]': 'state()',
	},
	template: `
		@if (component) {
			<ng-container [ngComponentOutlet]="component" />
		} @else {
			<ng-content />
		}

		@if (_showMoveButton()) {
			<button
				hlmBtn
				variant="ghost"
				size="icon-sm"
				class="spartan-dialog-move"
				data-slot="dialog-move"
				brnDialogMoveButton
				[attr.aria-describedby]="_moveDescriptionId"
			>
				<span class="sr-only">{{ moveLabel() }}</span>
				<ng-icon name="lucideMove" />
			</button>
			<span class="sr-only" [id]="_moveDescriptionId">{{ moveDescription() }}</span>
		}

		@if (showCloseButton()) {
			<button hlmBtn variant="ghost" size="icon-sm" class="spartan-dialog-close" hlmDialogClose>
				<span class="sr-only">{{ closeLabel() }}</span>
				<ng-icon name="lucideX" />
			</button>
		}
	`,
})
export class HlmDialogContent {
	private readonly _dialogRef = inject(BrnDialogRef);
	private readonly _dialogContext = injectBrnDialogContext<HlmDialogContentContext | null>({ optional: true });

	public readonly showCloseButton = input<boolean, BooleanInput>(this._dialogContext?.$showCloseButton ?? true, {
		transform: booleanAttribute,
	});
	public readonly closeLabel = input<string>(this._dialogContext?.$closeLabel ?? 'Close');

	/** Renders a move button for the keyboard, next to the close button. Needs `hlmDialogDrag` on this element. */
	public readonly showMoveButton = input<boolean, BooleanInput>(false, { transform: booleanAttribute });
	public readonly moveLabel = input<string>('Move dialog');
	public readonly moveDescription = input<string>('Use the arrow keys to move the dialog. Home centres it.');

	private readonly _drag = inject(BrnDialogDrag, { self: true, optional: true });
	protected readonly _moveDescriptionId = `hlm-dialog-move-description-${nextMoveDescriptionId++}`;
	protected readonly _showMoveButton = computed(
		() => this.showMoveButton() && !!this._drag && !this._drag.brnDialogDragDisabled(),
	);

	public readonly state = computed(() => this._dialogRef?.state() ?? 'closed');

	public readonly component = this._dialogContext?.$component;
	private readonly _dynamicComponentClass = this._dialogContext?.$dynamicComponentClass;

	constructor() {
		classes(() => [
			'spartan-dialog-content relative mx-auto w-[calc(100vw-2rem)] outline-none sm:mx-0',
			this._dynamicComponentClass,
		]);
	}
}
