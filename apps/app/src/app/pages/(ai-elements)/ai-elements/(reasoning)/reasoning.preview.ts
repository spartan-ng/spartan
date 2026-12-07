import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
	type ChatMessage,
	createChat,
	getMessageText,
	injectScriptedChat,
	type ReasoningPart,
} from '@spartan-ng/app/app/shared/ai/scripted-chat';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmMessageImports } from '@spartan-ng/helm/message';
import { HlmTraceImports } from '@spartan-ng/helm/trace';

const chat = createChat()
	.user('Why is the checkout deploy so slow?')
	.assistant(({ writer }) => {
		writer.reasoning(
			'The deploy log has three phases. Install takes 38s and the build takes 52s, both normal for this repo.\n\nImage optimization takes 3m 50s. It reruns on every deploy because its cache key includes the commit hash, so the cache never hits.',
			{ delayMs: 40 },
		);
		writer.sleep(400);
		writer.text(
			'Image optimization is the bottleneck. Key its cache on the lockfile and the image directory instead of the commit hash, and the deploy should take under two minutes.',
		);
	});

const transcript = chat.get();
const [question] = chat.get(1);

/** The reasoning of the finished transcript starts open. */
const openByDefault = (): Record<string, boolean | undefined> =>
	Object.fromEntries(transcript.map((message) => [`${message.id}-0`, true]));

@Component({
	selector: 'spartan-reasoning-preview',
	imports: [HlmMessageImports, HlmBubbleImports, HlmButtonImports, HlmTraceImports],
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
						@if (_reasoning(message); as reasoning) {
							<hlm-trace>
								@for (part of reasoning; track $index) {
									@let key = message.id + '-' + $index;
									@let running = part.state === 'streaming';

									@if (part.text) {
										<hlm-trace-collapsible [expanded]="_open()[key] ?? running" (expandedChange)="_toggle(key, $event)">
											<button hlmTraceCollapsibleTrigger>
												<hlm-trace-line [status]="running ? 'running' : undefined">
													<hlm-trace-title>{{ running ? 'Thinking' : 'Thought for 5s' }}</hlm-trace-title>
												</hlm-trace-line>
											</button>
											<hlm-trace-collapsible-content>
												<div class="whitespace-pre-wrap" [textContent]="part.text"></div>
											</hlm-trace-collapsible-content>
										</hlm-trace-collapsible>
									} @else {
										<hlm-trace-line [status]="running ? 'running' : undefined">
											<hlm-trace-title>Thinking</hlm-trace-title>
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
export class ReasoningPreview {
	protected readonly _chat = injectScriptedChat(chat, { messages: transcript, delayMs: 20 });

	/** Open state per reasoning line. Once the person opens or closes a line, their choice wins. */
	protected readonly _open = signal(openByDefault());

	protected _text(message: ChatMessage): string {
		return getMessageText(message);
	}

	protected _reasoning(message: ChatMessage): ReasoningPart[] | null {
		const parts = message.parts.filter((part): part is ReasoningPart => part.type === 'reasoning');
		return parts.length ? parts : null;
	}

	protected _toggle(key: string, open: boolean): void {
		this._open.update((state) => ({ ...state, [key]: open }));
	}

	protected _replay(): void {
		this._open.set({});
		this._chat.setMessages([]);
		void this._chat.sendMessage(question);
	}
}

export const defaultImports = `
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleCheck } from '@ng-icons/lucide';
import { HlmTraceImports } from '@spartan-ng/helm/trace';

@Component({
  imports: [HlmTraceImports, NgIcon],
  providers: [provideIcons({ lucideCircleCheck })],
})
`;

export const defaultSkeleton = `
<hlm-trace>
  <hlm-trace-collapsible>
    <button hlmTraceCollapsibleTrigger>
      <hlm-trace-line>
        <hlm-trace-icon>
          <ng-icon name="lucideCircleCheck" />
        </hlm-trace-icon>
        <hlm-trace-title>Thought</hlm-trace-title>
      </hlm-trace-line>
    </button>
    <hlm-trace-collapsible-content>
      <div class="whitespace-pre-wrap">{{ text }}</div>
    </hlm-trace-collapsible-content>
  </hlm-trace-collapsible>
</hlm-trace>
`;
