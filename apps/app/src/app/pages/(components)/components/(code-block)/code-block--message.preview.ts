import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmCodeBlockImports } from '@spartan-ng/helm/code-block';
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
						<p>Create a route handler that returns the stream:</p>
						<hlm-code-block>
							<hlm-code-block-header>
								<hlm-code-block-title>app/api/chat/route.ts</hlm-code-block-title>
								<hlm-code-block-actions>
									<button hlmCodeBlockCopyButton [value]="_route"></button>
								</hlm-code-block-actions>
							</hlm-code-block-header>
							<pre hlmCodeBlockContent [code]="_route"></pre>
						</hlm-code-block>
						<p>
							The client reads it with
							<code>useChat</code>
							.
						</p>
					</div>
				</div>
			</div>
		</div>
	`,
})
export class CodeBlockMessage {
	protected readonly _route = `import { streamText } from 'ai';

export async function POST(request: Request) {
	const { messages } = await request.json();

	const result = streamText({
		model: 'anthropic/claude-sonnet-4.5',
		messages,
	});

	return result.toUIMessageStreamResponse();
}`;
}
