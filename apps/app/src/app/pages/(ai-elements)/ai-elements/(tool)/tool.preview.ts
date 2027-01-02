import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTerminal } from '@ng-icons/lucide';
import {
	type ChatMessage,
	createChat,
	getMessageText,
	injectScriptedChat,
	type ToolPart,
} from '@spartan-ng/app/app/shared/ai/scripted-chat';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCodeBlockImports } from '@spartan-ng/helm/code-block';
import { HlmMessageImports } from '@spartan-ng/helm/message';
import { HlmTraceImports } from '@spartan-ng/helm/trace';

type RunCommandPart = ToolPart<{ command: string }, { stdout: string }>;

const chat = createChat()
	.user('Which package managers are installed?')
	.assistant(({ writer }) => {
		writer
			.tool('runCommand', { input: { command: 'node --version' } })
			.sleep(900)
			.output({ stdout: 'v24.18.0' });
		writer
			.tool('runCommand', { input: { command: 'npm --version' } })
			.sleep(900)
			.output({ stdout: '11.6.2' });
		writer
			.tool('runCommand', { input: { command: 'pnpm --version' } })
			.sleep(900)
			.error('command not found: pnpm');
		writer.text('Node 24 and npm 11 are installed. pnpm is not.');
	});

const transcript = chat.get();
const [question] = chat.get(1);

/** Failed calls of the finished transcript start open. */
const openByDefault = (): Record<string, boolean | undefined> =>
	Object.fromEntries(
		transcript
			.flatMap((message) => message.parts)
			.filter((part): part is RunCommandPart => part.type === 'tool-runCommand')
			.map((part) => [part.toolCallId, part.state === 'output-error']),
	);

@Component({
	selector: 'spartan-tool-preview',
	imports: [HlmMessageImports, HlmBubbleImports, HlmButtonImports, HlmTraceImports, HlmCodeBlockImports, NgIcon],
	providers: [provideIcons({ lucideTerminal })],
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
						@if (_tools(message); as tools) {
							<hlm-trace>
								@for (tool of tools; track tool.toolCallId) {
									@if (tool.state === 'output-available' || tool.state === 'output-error') {
										@let failed = tool.state === 'output-error';

										<hlm-trace-collapsible
											[expanded]="_open()[tool.toolCallId] ?? false"
											(expandedChange)="_toggle(tool.toolCallId, $event)"
										>
											<button hlmTraceCollapsibleTrigger>
												<hlm-trace-line [status]="failed ? 'error' : undefined">
													<hlm-trace-icon>
														<ng-icon name="lucideTerminal" />
													</hlm-trace-icon>
													<hlm-trace-title>
														{{ failed ? 'Failed to run' : 'Ran' }} {{ tool.input.command }}
													</hlm-trace-title>
												</hlm-trace-line>
											</button>
											<hlm-trace-collapsible-content>
												<hlm-code-block size="sm">
													<pre
														hlmCodeBlockContent
														wrap
														class="max-h-64"
														[code]="(failed ? tool.errorText : tool.output?.stdout) ?? ''"
													></pre>
												</hlm-code-block>
											</hlm-trace-collapsible-content>
										</hlm-trace-collapsible>
									} @else {
										<hlm-trace-line [status]="streaming ? 'running' : 'error'">
											<hlm-trace-icon>
												<ng-icon name="lucideTerminal" />
											</hlm-trace-icon>
											<hlm-trace-title>
												{{ streaming ? 'Running' : 'Failed to run' }} {{ tool.input.command }}
											</hlm-trace-title>
										</hlm-trace-line>
									}
								}
							</hlm-trace>
						}
						@if (_text(message); as text) {
							<p>{{ text }}</p>
						}
					</div>
				</div>
			}
		}
		@if (!_chat.busy()) {
			<button hlmBtn variant="outline" size="sm" class="mt-auto self-start" (click)="_replay()">Replay</button>
		}
	`,
})
export class ToolPreview {
	protected readonly _chat = injectScriptedChat(chat, { messages: transcript, delayMs: 20 });

	protected readonly _open = signal(openByDefault());

	protected _text(message: ChatMessage): string {
		return getMessageText(message);
	}

	protected _tools(message: ChatMessage): RunCommandPart[] | null {
		const tools = message.parts.filter((part): part is RunCommandPart => part.type === 'tool-runCommand');
		return tools.length ? tools : null;
	}

	protected _toggle(toolCallId: string, open: boolean): void {
		this._open.update((state) => ({ ...state, [toolCallId]: open }));
	}

	protected _replay(): void {
		this._open.set({});
		this._chat.setMessages([]);
		void this._chat.sendMessage(question);
	}
}

export const defaultImports = `
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTerminal } from '@ng-icons/lucide';
import { HlmCodeBlockImports } from '@spartan-ng/helm/code-block';
import { HlmTraceImports } from '@spartan-ng/helm/trace';

@Component({
  imports: [HlmCodeBlockImports, HlmTraceImports, NgIcon],
  providers: [provideIcons({ lucideTerminal })],
})
`;

export const defaultSkeleton = `
<hlm-trace>
  <hlm-trace-collapsible>
    <button hlmTraceCollapsibleTrigger>
      <hlm-trace-line>
        <hlm-trace-icon>
          <ng-icon name="lucideTerminal" />
        </hlm-trace-icon>
        <hlm-trace-title>Ran git status --short</hlm-trace-title>
      </hlm-trace-line>
    </button>
    <hlm-trace-collapsible-content>
      <hlm-code-block size="sm">
        <pre hlmCodeBlockContent wrap class="max-h-64" [code]="output"></pre>
      </hlm-code-block>
    </hlm-trace-collapsible-content>
  </hlm-trace-collapsible>
</hlm-trace>
`;
