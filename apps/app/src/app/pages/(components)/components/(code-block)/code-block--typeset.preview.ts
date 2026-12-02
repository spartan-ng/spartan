import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmCodeBlockImports, injectHighlightedCode } from '@spartan-ng/helm/code-block';

@Component({
	selector: 'spartan-code-block-typeset',
	imports: [HlmCodeBlockImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="typeset w-full max-w-md">
			<h3>Stream a response</h3>
			<p>
				Create a route handler that calls
				<code>streamText</code>
				and returns the stream to the client.
			</p>
			<hlm-code-block>
				<hlm-code-block-header>
					<hlm-code-block-title>app/api/chat/route.ts</hlm-code-block-title>
					<hlm-code-block-actions>
						<button hlmCodeBlockCopyButton [value]="_code"></button>
					</hlm-code-block-actions>
				</hlm-code-block-header>
				<pre hlmCodeBlockContent>
					@for (line of _lines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
				</pre>
			</hlm-code-block>
			<p>
				The
				<code>useChat</code>
				hook reads the stream on the client and renders the answer while it is written.
			</p>
		</div>
	`,
})
export class CodeBlockTypeset {
	protected readonly _code = `import { streamText } from 'ai';

export async function POST(request: Request) {
	const { messages } = await request.json();

	const result = streamText({
		model: 'anthropic/claude-sonnet-4.5',
		messages,
	});

	return result.toUIMessageStreamResponse();
}`;

	protected readonly _lines = injectHighlightedCode(
		() => this._code,
		() => 'typescript',
	);
}
