import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmCodeBlockImports, injectHighlightedCode } from '@spartan-ng/helm/code-block';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';

@Component({
	selector: 'spartan-code-block-tabs',
	imports: [HlmCodeBlockImports, HlmTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="w-full max-w-md">
			<hlm-tabs tab="route" class="w-full">
				<hlm-tabs-list aria-label="Files" class="mb-2">
					<button hlmTabsTrigger="route">route.ts</button>
					<button hlmTabsTrigger="chat">chat.tsx</button>
					<button hlmTabsTrigger="env">.env.local</button>
				</hlm-tabs-list>

				<div hlmTabsContent="route">
					<hlm-code-block>
						<hlm-code-block-header>
							<hlm-code-block-title>app/api/chat/route.ts</hlm-code-block-title>
							<hlm-code-block-actions>
								<button hlmCodeBlockCopyButton [value]="_route"></button>
							</hlm-code-block-actions>
						</hlm-code-block-header>
						<pre hlmCodeBlockContent>
							@for (line of _routeLines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
						</pre>
					</hlm-code-block>
				</div>

				<div hlmTabsContent="chat">
					<hlm-code-block>
						<hlm-code-block-header>
							<hlm-code-block-title>app/chat/chat.tsx</hlm-code-block-title>
							<hlm-code-block-actions>
								<button hlmCodeBlockCopyButton [value]="_chat"></button>
							</hlm-code-block-actions>
						</hlm-code-block-header>
						<pre hlmCodeBlockContent wrap>
							@for (line of _chatLines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
						</pre>
					</hlm-code-block>
				</div>

				<div hlmTabsContent="env">
					<hlm-code-block>
						<hlm-code-block-header>
							<hlm-code-block-title>.env.local</hlm-code-block-title>
							<hlm-code-block-actions>
								<button hlmCodeBlockCopyButton [value]="_env"></button>
							</hlm-code-block-actions>
						</hlm-code-block-header>
						<pre hlmCodeBlockContent>
							@for (line of _envLines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
						</pre>
					</hlm-code-block>
				</div>
			</hlm-tabs>
		</div>
	`,
})
export class CodeBlockTabs {
	protected readonly _route = `import { streamText } from 'ai';

export async function POST(request: Request) {
	const { messages } = await request.json();

	const result = streamText({
		model: 'anthropic/claude-sonnet-4.5',
		messages,
	});

	return result.toUIMessageStreamResponse();
}`;

	protected readonly _chat = `import { useChat } from '@ai-sdk/react';

export function Chat() {
	const { messages, sendMessage, status } = useChat();

	return (
		<form onSubmit={(event) => {
			event.preventDefault();
			sendMessage({ text: input });
		}}>
			<button disabled={status !== 'ready'}>Send</button>
		</form>
	);
}`;

	protected readonly _env = `AI_GATEWAY_API_KEY=your-api-key`;

	protected readonly _routeLines = injectHighlightedCode(
		() => this._route,
		() => 'typescript',
	);
	protected readonly _chatLines = injectHighlightedCode(
		() => this._chat,
		() => 'tsx',
	);
	protected readonly _envLines = injectHighlightedCode(
		() => this._env,
		() => 'bash',
	);
}
