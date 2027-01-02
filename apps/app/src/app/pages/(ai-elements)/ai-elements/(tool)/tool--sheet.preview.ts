import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideChevronRight, lucideFileText } from '@ng-icons/lucide';
import {
	type ChatMessage,
	type ChatMessagePart,
	createChat,
	getMessageText,
	injectScriptedChat,
	type ToolPart,
} from '@spartan-ng/app/app/shared/ai/scripted-chat';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCodeBlockImports } from '@spartan-ng/helm/code-block';
import { HlmMessageImports } from '@spartan-ng/helm/message';
import { HlmSheetImports } from '@spartan-ng/helm/sheet';
import { HlmTraceImports } from '@spartan-ng/helm/trace';

type ReadFilePart = ToolPart<{ path: string }, { path: string; content: string }>;

const PACKAGE_JSON = `{
  "name": "acme-chat",
  "private": true,
  "dependencies": {
    "@ai-sdk/angular": "^3.0.0",
    "@angular/core": "^21.0.0",
    "ai": "^7.0.0"
  }
}`;

const chat = createChat()
	.user('Which AI SDK version does this app use?')
	.assistant(({ writer }) => {
		writer
			.tool('readFile', { input: { path: 'package.json' } })
			.sleep(900)
			.output({ path: 'package.json', content: PACKAGE_JSON });
		writer.text('It uses ai 7 with @ai-sdk/angular 3.');
	});

const initialMessages = chat.get(0);

@Component({
	selector: 'spartan-tool-sheet',
	imports: [
		HlmMessageImports,
		HlmBubbleImports,
		HlmButtonImports,
		HlmTraceImports,
		HlmSheetImports,
		HlmCodeBlockImports,
		NgIcon,
	],
	providers: [provideIcons({ lucideChevronRight, lucideFileText })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'flex min-h-72 w-full max-w-sm flex-col gap-4 py-6 text-sm',
	},
	template: `
		@for (message of _chat.messages(); track message.id) {
			@if (message.role === 'user') {
				<div hlmMessage align="end">
					<div hlmMessageContent>
						<div hlmBubble align="end" variant="muted">
							<div hlmBubbleContent>{{ _text(message) }}</div>
						</div>
					</div>
				</div>
			} @else {
				@let streaming = _chat.busy() && $last;

				<div hlmMessage>
					<div hlmMessageContent class="gap-4">
						@for (part of message.parts; track $index) {
							@if (part.type === 'text') {
								<p>{{ part.text }}</p>
							} @else if (_file(part); as tool) {
								@if (tool.state === 'output-available' && tool.output; as file) {
									<hlm-trace>
										<hlm-sheet>
											<button hlmSheetTrigger side="right" hlmTraceLine>
												<hlm-trace-icon>
													<ng-icon name="lucideFileText" />
												</hlm-trace-icon>
												<hlm-trace-title>Read {{ file.path }}</hlm-trace-title>
												<hlm-trace-icon>
													<ng-icon name="lucideChevronRight" />
												</hlm-trace-icon>
											</button>
											<hlm-sheet-content *hlmSheetPortal="let ctx">
												<hlm-sheet-header>
													<h3 hlmSheetTitle class="font-mono">{{ file.path }}</h3>
													<p hlmSheetDescription>{{ _lineCount(file.content) }} lines</p>
												</hlm-sheet-header>
												<hlm-code-block class="mx-4 mb-4 w-auto">
													<pre hlmCodeBlockContent lineNumbers [code]="file.content"></pre>
												</hlm-code-block>
											</hlm-sheet-content>
										</hlm-sheet>
									</hlm-trace>
								} @else {
									@let running = streaming && (tool.state === 'input-streaming' || tool.state === 'input-available');

									<hlm-trace>
										<hlm-trace-line [status]="running ? 'running' : 'error'">
											<hlm-trace-icon>
												<ng-icon name="lucideFileText" />
											</hlm-trace-icon>
											<hlm-trace-title>
												{{ running ? 'Reading' : 'Failed to read' }} {{ tool.input.path }}
											</hlm-trace-title>
										</hlm-trace-line>
									</hlm-trace>
								}
							}
						}
					</div>
				</div>
			}
		}
		@if (!_chat.busy()) {
			<button hlmBtn variant="outline" size="sm" class="mt-auto self-start" (click)="_advance()">
				{{ _chat.nextMessage() ? 'Send message' : 'Reset' }}
			</button>
		}
	`,
})
export class ToolSheet {
	protected readonly _chat = injectScriptedChat(chat, { messages: initialMessages, delayMs: 20 });

	protected _text(message: ChatMessage): string {
		return getMessageText(message);
	}

	protected _file(part: ChatMessagePart): ReadFilePart | null {
		return part.type === 'tool-readFile' ? (part as ReadFilePart) : null;
	}

	protected _lineCount(content: string): number {
		return content.split('\n').length;
	}

	protected _advance(): void {
		const next = this._chat.nextMessage();

		if (next) {
			void this._chat.sendMessage(next);
		} else {
			this._chat.setMessages(initialMessages);
		}
	}
}
