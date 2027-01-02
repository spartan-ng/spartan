import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { HlmCodeBlockImports } from '@spartan-ng/helm/code-block';
import { marked } from 'marked';
import remend from 'remend';

interface MarkdownBlock {
	/** The source of a fenced code block, or `null` for everything else. */
	code: string | null;
	html: string;
}

/**
 * Renders a reply that is still streaming. `remend` closes syntax the model has not finished yet, `marked`
 * splits the text into blocks, and fenced code goes to Code Block. Angular sanitises everything bound to
 * `innerHTML`, so scripts and `javascript:` links never reach the page.
 */
@Component({
	selector: 'spartan-markdown',
	imports: [HlmCodeBlockImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class:
			'flex min-w-0 flex-col gap-3 [&_a]:underline [&_a]:underline-offset-4 [&_h1]:text-base [&_h1]:font-semibold [&_h2]:font-semibold [&_h3]:font-semibold [&_ol]:list-decimal [&_ol]:ps-5 [&_p>code]:rounded-sm [&_p>code]:bg-muted [&_p>code]:px-1 [&_p>code]:py-0.5 [&_p>code]:font-mono [&_p>code]:text-[0.9em] [&_li>code]:rounded-sm [&_li>code]:bg-muted [&_li>code]:px-1 [&_li>code]:font-mono [&_ul]:list-disc [&_ul]:ps-5',
	},
	template: `
		@for (block of _blocks(); track $index) {
			@if (block.code !== null) {
				<hlm-code-block>
					<hlm-code-block-actions>
						<button hlmCodeBlockCopyButton [value]="block.code"></button>
					</hlm-code-block-actions>
					<pre hlmCodeBlockContent wrap [code]="block.code"></pre>
				</hlm-code-block>
			} @else {
				<div [innerHTML]="block.html"></div>
			}
		}
	`,
})
export class Markdown {
	public readonly content = input.required<string>();

	protected readonly _blocks = computed<MarkdownBlock[]>(() => {
		const tokens = marked.lexer(remend(this.content()));

		return tokens
			.filter((token) => token.type !== 'space')
			.map((token) =>
				token.type === 'code'
					? { code: token.text, html: '' }
					: { code: null, html: marked.parser(Object.assign([token], { links: tokens.links })) },
			);
	});
}
