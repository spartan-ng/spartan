import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import type { SafeHtml } from '@angular/platform-browser';
import { classes } from '@spartan-ng/helm/utils';
import { cva, VariantProps } from 'class-variance-authority';

const codeBlockLineVariants = cva(
	"spartan-code-block-line relative block min-h-lh after:absolute after:top-0 after:select-none in-data-numbered:col-span-2 in-data-numbered:grid in-data-numbered:grid-cols-subgrid in-data-numbered:[counter-increment:line] in-data-numbered:before:content-[counter(line)] in-data-numbered:before:select-none in-data-numbered:supports-[content:counter(line)_/_'']:before:content-[counter(line)_/_'']",
	{
		variants: {
			variant: {
				default: 'spartan-code-block-line-variant-default',
				added: 'spartan-code-block-line-variant-added',
				removed: 'spartan-code-block-line-variant-removed',
				highlighted: 'spartan-code-block-line-variant-highlighted',
			},
		},
		defaultVariants: {
			variant: 'default',
		},
	},
);

type CodeBlockLineVariants = VariantProps<typeof codeBlockLineVariants>;

@Component({
	// eslint-disable-next-line @angular-eslint/component-selector
	selector: 'span[hlmCodeBlockLine]',
	exportAs: 'hlmCodeBlockLine',
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: { 'data-slot': 'code-block-line', '[attr.data-variant]': 'variant()' },
	template: `
		<span data-slot="code-block-line-content" class="min-w-0">
			@if (_blank()) {
				<span>{{ _newline }}</span>
			} @else if (html(); as value) {
				<span [innerHTML]="value"></span>
			} @else {
				<ng-content />
			}
		</span>
	`,
})
export class HlmCodeBlockLine {
	public readonly variant = input<CodeBlockLineVariants['variant']>('default');

	/**
	 * Pre-highlighted markup for one line, as returned by `injectHighlightedCode`.
	 * An empty string renders a blank line; `null` projects children.
	 */
	public readonly html = input<string | SafeHtml | null>(null);

	/** An empty string marks a blank line, so copying a selection keeps it. */
	protected readonly _blank = computed(() => this.html() === '');

	protected readonly _newline = '\n';

	constructor() {
		classes(() => codeBlockLineVariants({ variant: this.variant() }));
	}
}
