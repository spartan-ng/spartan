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
				Create a service that reads the stream from
				<code>/api/chat</code>
				and appends each chunk to a signal.
			</p>
			<hlm-code-block>
				<hlm-code-block-header>
					<hlm-code-block-title>app/chat/chat.service.ts</hlm-code-block-title>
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
				The template renders the
				<code>reply</code>
				signal while the answer is written.
			</p>
		</div>
	`,
})
export class CodeBlockTypeset {
	protected readonly _code = `import { Injectable, signal } from '@angular/core';

@Injectable({ providedIn: 'root' })
export class ChatService {
	readonly reply = signal('');

	async stream(prompt: string): Promise<void> {
		const response = await fetch('/api/chat', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ prompt }),
		});

		if (!response.body) return;

		const reader = response.body.getReader();
		const decoder = new TextDecoder();

		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;
			this.reply.update((reply) => reply + decoder.decode(value, { stream: true }));
		}
	}
}`;

	protected readonly _lines = injectHighlightedCode(
		() => this._code,
		() => 'typescript',
	);
}
