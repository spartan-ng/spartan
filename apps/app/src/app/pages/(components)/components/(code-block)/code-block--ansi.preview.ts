import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTerminal } from '@ng-icons/lucide';
import { HlmCodeBlockImports, injectHighlightedCode } from '@spartan-ng/helm/code-block';

const ESC = String.fromCharCode(27);

@Component({
	selector: 'spartan-code-block-ansi',
	imports: [HlmCodeBlockImports, NgIcon],
	providers: [provideIcons({ lucideTerminal })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="w-full max-w-md">
			<hlm-code-block>
				<hlm-code-block-header>
					<hlm-code-block-title>
						<ng-icon name="lucideTerminal" />
						Terminal
					</hlm-code-block-title>
					<hlm-code-block-actions>
						<button hlmCodeBlockCopyButton [value]="_output"></button>
					</hlm-code-block-actions>
				</hlm-code-block-header>
				<pre hlmCodeBlockContent wrap>
					@for (line of _lines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
				</pre>
			</hlm-code-block>
		</div>
	`,
})
export class CodeBlockAnsi {
	protected readonly _output = `$ pnpm test
${ESC}[32m✓${ESC}[39m src/format.test.ts ${ESC}[2m(4 tests)${ESC}[22m
${ESC}[32m✓${ESC}[39m src/parse.test.ts ${ESC}[2m(7 tests)${ESC}[22m
${ESC}[31m✗${ESC}[39m src/stream.test.ts ${ESC}[2m(3 tests | 1 failed)${ESC}[22m
${ESC}[31mAssertionError: expected 'hello' to be 'hello world'${ESC}[39m
Tests  ${ESC}[31m1 failed${ESC}[39m | ${ESC}[32m13 passed${ESC}[39m (14)`;

	protected readonly _lines = injectHighlightedCode(
		() => this._output,
		() => 'ansi',
	);
}
