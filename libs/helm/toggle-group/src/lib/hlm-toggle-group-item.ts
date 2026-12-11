import { computed, Directive, input } from '@angular/core';
import { BrnToggleGroupItem } from '@spartan-ng/brain/toggle-group';
import { toggleVariants, ToggleVariants } from '@spartan-ng/helm/toggle';
import { classes } from '@spartan-ng/helm/utils';
import { injectHlmToggleGroup } from './hlm-toggle-group.token';

@Directive({
	selector: 'button[hlmToggleGroupItem]',
	exportAs: 'hlmToggleGroupItem',
	hostDirectives: [
		{
			directive: BrnToggleGroupItem,
			inputs: ['id', 'value', 'disabled', 'state', 'aria-label', 'type'],
			outputs: ['stateChange'],
		},
	],
	host: {
		'data-slot': 'toggle-group-item',
		'[attr.data-variant]': '_variant()',
		'[attr.data-size]': '_size()',
		'[attr.data-spacing]': '_toggleGroup.spacing()',
	},
})
export class HlmToggleGroupItem {
	protected readonly _toggleGroup = injectHlmToggleGroup();

	/** Overrides the group's variant for this item. Uses the group's variant when unset. */
	public readonly variant = input<ToggleVariants['variant']>();
	/** Overrides the group's size for this item. Uses the group's size when unset. */
	public readonly size = input<ToggleVariants['size']>();

	protected readonly _variant = computed(() => this.variant() ?? this._toggleGroup.variant());
	protected readonly _size = computed(() => this.size() ?? this._toggleGroup.size());

	constructor() {
		classes(() => [
			'spartan-toggle-group-item shrink-0 focus:z-10 focus-visible:z-10 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:border-s-0 group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:border-t-0 group-data-horizontal/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-s group-data-vertical/toggle-group:data-[spacing=0]:data-[variant=outline]:first:border-t',
			toggleVariants({
				variant: this._variant(),
				size: this._size(),
			}),
		]);
	}
}
