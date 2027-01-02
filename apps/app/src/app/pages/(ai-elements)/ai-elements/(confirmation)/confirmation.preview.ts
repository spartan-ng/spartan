import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleCheck, lucideLoaderCircle, lucideTerminal } from '@ng-icons/lucide';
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
import { HlmItemImports } from '@spartan-ng/helm/item';
import { HlmMessageImports } from '@spartan-ng/helm/message';
import { HlmTraceImports } from '@spartan-ng/helm/trace';

type RunCommandPart = ToolPart<{ command: string }, { stdout: string }>;

const chat = createChat()
	.user('Clean up the build folder.')
	.sleep(600)
	.assistant(({ writer }) => {
		writer.reasoning(
			'The build output lives in dist. Deleting it cannot be undone, so I should ask before I run the command.',
		);
		writer.sleep(400);
		writer.tool('runCommand', {
			input: { command: 'rm -rf dist' },
			needsApproval: true,
			output: { stdout: '' },
		});
	})
	.assistant(({ writer, toolCall }) => {
		writer.sleep(600);
		writer.text(toolCall?.approved ? 'Removed the dist folder.' : 'Okay, I left the dist folder in place.');
	});

const initialMessages = chat.get(0);

@Component({
	selector: 'spartan-confirmation-preview',
	imports: [HlmMessageImports, HlmBubbleImports, HlmButtonImports, HlmItemImports, HlmTraceImports, NgIcon],
	providers: [provideIcons({ lucideCircleCheck, lucideLoaderCircle, lucideTerminal })],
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
				<div hlmMessage>
					<div hlmMessageContent class="gap-4">
						@for (part of message.parts; track $index) {
							@if (part.type === 'text') {
								<p>{{ part.text }}</p>
							} @else if (part.type === 'reasoning') {
								@let key = message.id + '-' + $index;
								@let running = part.state === 'streaming';

								<hlm-trace>
									<hlm-trace-collapsible [expanded]="_open()[key] ?? running" (expandedChange)="_toggle(key, $event)">
										<button hlmTraceCollapsibleTrigger>
											<hlm-trace-line [status]="running ? 'running' : undefined">
												<hlm-trace-icon>
													@if (running) {
														<ng-icon name="lucideLoaderCircle" class="motion-safe:animate-spin" />
													} @else {
														<ng-icon name="lucideCircleCheck" />
													}
												</hlm-trace-icon>
												<hlm-trace-title>{{ running ? 'Thinking' : 'Thought' }}</hlm-trace-title>
											</hlm-trace-line>
										</button>
										<hlm-trace-collapsible-content>
											<div class="whitespace-pre-wrap" [textContent]="part.text"></div>
										</hlm-trace-collapsible-content>
									</hlm-trace-collapsible>
								</hlm-trace>
							} @else if (_command(part); as tool) {
								@if (tool.state === 'approval-requested') {
									<!-- A pending approval is a prompt, not activity, so it sits outside the trace. -->
									<hlm-item variant="outline" size="sm">
										<hlm-item-media variant="icon">
											<ng-icon name="lucideTerminal" />
										</hlm-item-media>
										<hlm-item-content>
											<hlm-item-title>Run {{ tool.input.command }}?</hlm-item-title>
											<p hlmItemDescription>The command runs in this project.</p>
										</hlm-item-content>
										<hlm-item-actions>
											<button hlmBtn variant="outline" size="sm" (click)="_answer(tool, false)">Deny</button>
											<button hlmBtn size="sm" (click)="_answer(tool, true)">Approve</button>
										</hlm-item-actions>
									</hlm-item>
								} @else {
									@let denied = _denied(tool);
									@let ran = tool.state === 'output-available';

									<hlm-trace>
										<hlm-trace-line [status]="!denied && !ran ? 'running' : undefined">
											<hlm-trace-icon>
												<ng-icon name="lucideTerminal" />
											</hlm-trace-icon>
											<hlm-trace-title>
												{{ denied ? 'Denied' : ran ? 'Ran' : 'Running' }} {{ tool.input.command }}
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
export class ConfirmationPreview {
	protected readonly _chat = injectScriptedChat(chat, { messages: initialMessages, delayMs: 20 });

	/** Open state per reasoning line. Once the person opens or closes a line, their choice wins. */
	protected readonly _open = signal<Record<string, boolean | undefined>>({});

	protected _text(message: ChatMessage): string {
		return getMessageText(message);
	}

	protected _command(part: ChatMessagePart): RunCommandPart | null {
		return part.type === 'tool-runCommand' ? (part as RunCommandPart) : null;
	}

	protected _denied(part: RunCommandPart): boolean {
		return part.state === 'output-denied' || (part.state === 'approval-responded' && !part.approval?.approved);
	}

	protected _answer(part: RunCommandPart, approved: boolean): void {
		if (part.approval) void this._chat.addToolApprovalResponse({ id: part.approval.id, approved });
	}

	protected _toggle(key: string, open: boolean): void {
		this._open.update((state) => ({ ...state, [key]: open }));
	}

	protected _advance(): void {
		const next = this._chat.nextMessage();

		if (next) {
			void this._chat.sendMessage(next);
		} else {
			this._open.set({});
			this._chat.setMessages(initialMessages);
		}
	}
}

export const defaultImports = `
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTerminal } from '@ng-icons/lucide';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmItemImports } from '@spartan-ng/helm/item';

@Component({
  imports: [HlmButtonImports, HlmItemImports, NgIcon],
  providers: [provideIcons({ lucideTerminal })],
})
`;

export const defaultSkeleton = `
<hlm-item variant="outline" size="sm">
  <hlm-item-media variant="icon">
    <ng-icon name="lucideTerminal" />
  </hlm-item-media>
  <hlm-item-content>
    <hlm-item-title>Run {{ command }}?</hlm-item-title>
    <p hlmItemDescription>The command runs in this project.</p>
  </hlm-item-content>
  <hlm-item-actions>
    <button hlmBtn variant="outline" size="sm" (click)="deny()">Deny</button>
    <button hlmBtn size="sm" (click)="approve()">Approve</button>
  </hlm-item-actions>
</hlm-item>
`;
