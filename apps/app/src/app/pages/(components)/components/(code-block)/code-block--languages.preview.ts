import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmCodeBlockImports, injectHighlightedCode } from '@spartan-ng/helm/code-block';

@Component({
	selector: 'spartan-code-block-languages',
	imports: [HlmCodeBlockImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="grid w-full max-w-md gap-4">
			<hlm-code-block>
				<hlm-code-block-header>
					<hlm-code-block-title>app/globals.css</hlm-code-block-title>
					<hlm-code-block-actions>
						<button hlmCodeBlockCopyButton [value]="_css"></button>
					</hlm-code-block-actions>
				</hlm-code-block-header>
				<pre hlmCodeBlockContent>
					@for (line of _cssLines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
				</pre>
			</hlm-code-block>

			<hlm-code-block>
				<hlm-code-block-header>
					<hlm-code-block-title>main.py</hlm-code-block-title>
					<hlm-code-block-actions>
						<button hlmCodeBlockCopyButton [value]="_python"></button>
					</hlm-code-block-actions>
				</hlm-code-block-header>
				<pre hlmCodeBlockContent>
					@for (line of _pythonLines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
				</pre>
			</hlm-code-block>

			<hlm-code-block>
				<hlm-code-block-header>
					<hlm-code-block-title>notes.txt</hlm-code-block-title>
					<hlm-code-block-actions>
						<button hlmCodeBlockCopyButton [value]="_text"></button>
					</hlm-code-block-actions>
				</hlm-code-block-header>
				<pre hlmCodeBlockContent>
					@for (line of _textLines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
				</pre>
			</hlm-code-block>
		</div>
	`,
})
export class CodeBlockLanguages {
	protected readonly _css = `@import "tailwindcss";

:root {
  --radius: 0.625rem;
}`;

	protected readonly _python = `def greet(name: str) -> str:
    return f"Hello, {name}!"`;

	protected readonly _text = `A language that is not in the list renders as plain text.`;

	protected readonly _cssLines = injectHighlightedCode(
		() => this._css,
		() => 'css',
	);
	protected readonly _pythonLines = injectHighlightedCode(
		() => this._python,
		() => 'python',
	);
	// `text` is not registered, so this block falls back to plain lines.
	protected readonly _textLines = injectHighlightedCode(
		() => this._text,
		() => 'text',
	);
}
