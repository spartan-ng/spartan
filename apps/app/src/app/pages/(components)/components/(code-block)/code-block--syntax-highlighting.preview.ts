import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmCodeBlockImports, injectHighlightedCode } from '@spartan-ng/helm/code-block';

@Component({
	selector: 'spartan-code-block-syntax-highlighting',
	imports: [HlmCodeBlockImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="w-full max-w-md">
			<hlm-code-block>
				<hlm-code-block-header>
					<hlm-code-block-title>getWeather output</hlm-code-block-title>
					<hlm-code-block-actions>
						<button hlmCodeBlockCopyButton [value]="_code"></button>
					</hlm-code-block-actions>
				</hlm-code-block-header>
				<pre hlmCodeBlockContent lineNumbers>
					@for (line of _lines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
				</pre>
			</hlm-code-block>
		</div>
	`,
})
export class CodeBlockSyntaxHighlighting {
	protected readonly _code = `{
  "location": "San Francisco",
  "temperature": 18,
  "unit": "celsius",
  "conditions": ["fog", "wind"]
}`;

	protected readonly _lines = injectHighlightedCode(
		() => this._code,
		() => 'json',
	);
}
