import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmCodeBlockImports, injectHighlightedCode } from '@spartan-ng/helm/code-block';
import { HlmMessageImports } from '@spartan-ng/helm/message';

@Component({
	selector: 'spartan-code-block-message',
	imports: [HlmBubbleImports, HlmCodeBlockImports, HlmMessageImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div hlmMessage class="w-full max-w-md">
			<div hlmMessageContent>
				<div hlmBubble variant="muted">
					<div hlmBubbleContent class="flex flex-col gap-3">
						<p>How do I stream a response?</p>
						<p>Create a service that reads the stream and appends each chunk:</p>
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
							The template renders the reply from the
							<code>reply</code>
							signal while it is written.
						</p>
					</div>
				</div>
			</div>
		</div>
	`,
})
export class CodeBlockMessage {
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
