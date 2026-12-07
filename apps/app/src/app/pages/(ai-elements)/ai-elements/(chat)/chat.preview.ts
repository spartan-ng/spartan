import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import {
	lucideArrowUp,
	lucideCircleCheck,
	lucideFileText,
	lucideGlobe,
	lucideLoaderCircle,
	lucideMessageCircleDashed,
	lucidePaperclip,
	lucidePlus,
	lucideRotateCw,
	lucideTelescope,
	lucideTerminal,
	lucideX,
} from '@ng-icons/lucide';
import { Markdown } from '@spartan-ng/app/app/shared/ai/markdown/markdown.example';
import {
	type ChatMessage,
	type ChatMessagePart,
	createChat,
	getMessageText,
	injectScriptedChat,
	type ToolPart,
} from '@spartan-ng/app/app/shared/ai/scripted-chat';
import { HlmAttachmentImports } from '@spartan-ng/helm/attachment';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmCodeBlockImports } from '@spartan-ng/helm/code-block';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmEmptyImports } from '@spartan-ng/helm/empty';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmMessageImports } from '@spartan-ng/helm/message';
import { HlmMessageScrollerImports } from '@spartan-ng/helm/message-scroller';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';
import { HlmTraceImports } from '@spartan-ng/helm/trace';

type RunCommandPart = ToolPart<{ command: string }, { stdout: string }>;

const chat = createChat()
	.user('Add a dark mode toggle to the settings page.')
	.sleep(600)
	.assistant(({ writer }) => {
		writer.reasoning(
			'I need to know how themes are set up before I add a toggle. If a theme service already exists, the toggle only has to call it.',
		);
		writer.sleep(400);
		writer
			.tool('runCommand', { input: { command: 'rg -l ThemeService src' } })
			.sleep(800)
			.output({ stdout: 'src/app/theme.service.ts' });
		writer.sleep(500);
		writer.text(`A \`ThemeService\` already exists in \`src/app/theme.service.ts\`, so the toggle only has to call \`setTheme\`.

**Changes**

- Added \`mode-toggle.ts\` with a Light and Dark option.
- Put \`<app-mode-toggle />\` next to the Appearance heading in \`settings.ts\`.

\`\`\`ts
protected readonly _theme = inject(ThemeService);
\`\`\`
`);
	})
	.user('Make it follow the system setting by default.')
	.sleep(600)
	.assistant(({ writer }) => {
		writer.reasoning('The default theme lives in the service. I should check what it is set to now.');
		writer.sleep(400);
		writer
			.tool('runCommand', { input: { command: 'rg -n defaultTheme src/app/theme.service.ts' } })
			.sleep(800)
			.output({ stdout: "12:  private readonly _default = signal<Theme>('light');" });
		writer.sleep(500);
		writer.text(`It was set to \`light\`. I changed it in \`theme.service.ts\`:

\`\`\`ts
private readonly _default = signal<Theme>('system');
\`\`\`

New visitors now get the theme from their OS. The toggle also has a **System** option, so anyone who picked Light or Dark can switch back.
`);
	})
	.user('Run the build before I ship it.')
	.sleep(600)
	.assistant(({ writer }) => {
		writer
			.tool('runCommand', { input: { command: 'pnpm build' } })
			.sleep(1600)
			.output({
				stdout:
					'✓ Compiled successfully in 4.2s\n✓ Linting and checking validity of types\n✓ Generated 12 static pages',
			});
		writer.sleep(500);
		writer.text(`The build passes, so it is ready to ship.

- Compiled in **4.2s**.
- No lint or type errors.
- Generated all **12** static pages.
`);
	});

type AttachedFile = { id: string; name: string };

const tools = [
	{ id: 'web-search', name: 'Web search', icon: 'lucideGlobe' },
	{ id: 'deep-research', name: 'Deep research', icon: 'lucideTelescope' },
	{ id: 'run-commands', name: 'Run commands', icon: 'lucideTerminal' },
];

const initialMessages = chat.get(0);
const fallback = 'This demo only knows the scripted turns. Press reset to start over.';

@Component({
	selector: 'spartan-chat-preview',
	imports: [
		HlmMessageScrollerImports,
		HlmMessageImports,
		HlmAttachmentImports,
		HlmBubbleImports,
		HlmDropdownMenuImports,
		HlmButtonImports,
		HlmCodeBlockImports,
		HlmEmptyImports,
		HlmInputGroupImports,
		HlmTooltipImports,
		HlmTraceImports,
		NgIcon,
		Markdown,
	],
	providers: [
		provideIcons({
			lucideArrowUp,
			lucideCircleCheck,
			lucideFileText,
			lucideGlobe,
			lucideLoaderCircle,
			lucideMessageCircleDashed,
			lucidePaperclip,
			lucidePlus,
			lucideRotateCw,
			lucideTelescope,
			lucideTerminal,
			lucideX,
		}),
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'mx-auto block w-full max-w-lg text-sm',
	},
	template: `
		<div hlmMessageScrollerProvider autoScroll>
			<div class="flex h-[34rem] w-full flex-col gap-4 py-4">
				<div class="flex items-start justify-between gap-4 px-4">
					<div class="flex flex-col gap-1">
						<div class="font-medium">New Thread</div>
						<div class="text-muted-foreground">Ask the agent to change your code.</div>
					</div>
					<button
						hlmBtn
						type="button"
						variant="outline"
						size="icon"
						hlmTooltip="Reset"
						aria-label="Reset conversation"
						[disabled]="_chat.busy()"
						(click)="_reset()"
					>
						<ng-icon name="lucideRotateCw" />
					</button>
				</div>

				<div class="min-h-0 flex-1">
					@if (_chat.messages().length === 0) {
						<hlm-empty class="h-full">
							<hlm-empty-header>
								<hlm-empty-media variant="icon">
									<ng-icon name="lucideMessageCircleDashed" />
								</hlm-empty-media>
								<div hlmEmptyTitle>What should we build?</div>
								<div hlmEmptyDescription>
									The agent can read your code, run commands and make changes. Press send to start.
								</div>
							</hlm-empty-header>
						</hlm-empty>
					} @else {
						<div hlmMessageScroller>
							<div hlmMessageScrollerViewport aria-label="Conversation">
								<div hlmMessageScrollerContent class="gap-6 px-4" [attr.aria-busy]="_chat.busy() ? 'true' : null">
									@for (message of _chat.messages(); track message.id) {
										@if (message.role === 'user') {
											<div
												hlmMessageScrollerItem
												scrollAnchor
												class="motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2 duration-300"
												[messageId]="message.id"
											>
												<div hlmMessage align="end">
													<div hlmMessageContent>
														<div hlmBubble align="end" variant="muted">
															<div hlmBubbleContent>{{ _text(message) }}</div>
														</div>
													</div>
												</div>
											</div>
										} @else {
											<div hlmMessageScrollerItem [messageId]="message.id">
												<div hlmMessage>
													<div hlmMessageContent class="gap-4">
														@for (part of message.parts; track $index) {
															@if (part.type === 'text') {
																<spartan-markdown [content]="part.text" />
															} @else if (part.type === 'reasoning') {
																@let key = message.id + '-' + $index;
																@let running = part.state === 'streaming';

																<hlm-trace>
																	<hlm-trace-collapsible
																		[expanded]="_open()[key] ?? running"
																		(expandedChange)="_toggle(key, $event)"
																	>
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
																@let done = tool.state === 'output-available';

																<hlm-trace>
																	@if (done) {
																		<hlm-trace-collapsible
																			[expanded]="_open()[tool.toolCallId] ?? false"
																			(expandedChange)="_toggle(tool.toolCallId, $event)"
																		>
																			<button hlmTraceCollapsibleTrigger>
																				<hlm-trace-line>
																					<hlm-trace-icon>
																						<ng-icon name="lucideTerminal" />
																					</hlm-trace-icon>
																					<hlm-trace-title>Ran {{ tool.input.command }}</hlm-trace-title>
																				</hlm-trace-line>
																			</button>
																			<hlm-trace-collapsible-content>
																				<hlm-code-block size="sm">
																					<pre
																						hlmCodeBlockContent
																						wrap
																						class="max-h-64"
																						[code]="tool.output?.stdout ?? ''"
																					></pre>
																				</hlm-code-block>
																			</hlm-trace-collapsible-content>
																		</hlm-trace-collapsible>
																	} @else {
																		<hlm-trace-line status="running">
																			<hlm-trace-icon>
																				<ng-icon name="lucideTerminal" />
																			</hlm-trace-icon>
																			<hlm-trace-title>Running {{ tool.input.command }}</hlm-trace-title>
																		</hlm-trace-line>
																	}
																</hlm-trace>
															}
														}
													</div>
												</div>
											</div>
										}
									}
								</div>
								<button hlmMessageScrollerButton></button>
							</div>
						</div>
					}
				</div>

				<form #form class="px-4" (submit)="_submit($event)">
					<input
						#fileInput
						type="file"
						multiple
						class="sr-only"
						tabindex="-1"
						aria-hidden="true"
						(change)="_attach($event)"
					/>
					<hlm-input-group>
						@if (_files().length > 0 || _enabled().length > 0) {
							<hlm-input-group-addon align="block-start" class="flex-wrap">
								@for (file of _files(); track file.id) {
									<div hlmAttachment size="sm">
										<div hlmAttachmentMedia>
											<ng-icon name="lucideFileText" />
										</div>
										<div hlmAttachmentContent>
											<span hlmAttachmentTitle>{{ file.name }}</span>
										</div>
										<div hlmAttachmentActions>
											<button hlmAttachmentAction [attr.aria-label]="'Remove ' + file.name" (click)="_remove(file.id)">
												<ng-icon name="lucideX" />
											</button>
										</div>
									</div>
								}
								@for (tool of _enabled(); track tool.id) {
									<div hlmAttachment size="sm">
										<div hlmAttachmentMedia>
											<ng-icon [name]="tool.icon" />
										</div>
										<div hlmAttachmentContent>
											<span hlmAttachmentTitle>{{ tool.name }}</span>
										</div>
										<div hlmAttachmentActions>
											<button
												hlmAttachmentAction
												[attr.aria-label]="'Turn off ' + tool.name"
												(click)="_toggleTool(tool.id)"
											>
												<ng-icon name="lucideX" />
											</button>
										</div>
									</div>
								}
							</hlm-input-group-addon>
						}
						<textarea
							hlmInputGroupTextarea
							class="p-3"
							aria-label="Message"
							placeholder="Ask the agent to change your code..."
							[value]="_field()"
							(input)="_onInput($event)"
							(keydown.enter)="_onEnter($event, form)"
						></textarea>
						<hlm-input-group-addon align="block-end">
							<button
								hlmInputGroupButton
								type="button"
								size="icon-sm"
								variant="outline"
								class="rounded-full"
								aria-label="Attach"
								align="start"
								side="top"
								[hlmDropdownMenuTrigger]="attachMenu"
							>
								<ng-icon name="lucidePlus" />
							</button>
							<button
								hlmInputGroupButton
								type="submit"
								size="icon-sm"
								variant="default"
								class="ms-auto rounded-full"
								aria-label="Send"
								[disabled]="!_canSend()"
							>
								<ng-icon name="lucideArrowUp" />
							</button>
						</hlm-input-group-addon>
					</hlm-input-group>

					<ng-template #attachMenu>
						<hlm-dropdown-menu class="w-48">
							<button hlmDropdownMenuItem (triggered)="fileInput.click()">
								<ng-icon name="lucidePaperclip" />
								Add files
							</button>
							<hlm-dropdown-menu-separator />
							@for (tool of _tools; track tool.id) {
								<button
									hlmDropdownMenuCheckbox
									[keepOpen]="false"
									[checked]="_isOn(tool.id)"
									(triggered)="_toggleTool(tool.id)"
								>
									<ng-icon [name]="tool.icon" />
									{{ tool.name }}
									<hlm-dropdown-menu-checkbox-indicator />
								</button>
							}
						</hlm-dropdown-menu>
					</ng-template>
				</form>
			</div>
		</div>
	`,
})
export class ChatPreview {
	protected readonly _chat = injectScriptedChat(chat, { messages: initialMessages, delayMs: 16, fallback });

	/** What the person typed. While it is `null`, the field shows the next scripted message. */
	private readonly _draft = signal<string | null>(null);
	private _typed = 0;

	protected readonly _tools = tools;
	protected readonly _files = signal<AttachedFile[]>([]);
	private readonly _on = signal<string[]>([]);
	protected readonly _enabled = computed(() => tools.filter((tool) => this._on().includes(tool.id)));

	/** Open state per step. Once the person opens or closes a step, their choice wins. */
	protected readonly _open = signal<Record<string, boolean | undefined>>({});

	protected _field(): string {
		return this._draft() ?? this._scriptedText();
	}

	protected _canSend(): boolean {
		return !this._chat.busy() && this._field().trim().length > 0;
	}

	protected _isOn(id: string): boolean {
		return this._on().includes(id);
	}

	protected _toggleTool(id: string): void {
		this._on.update((on) => (on.includes(id) ? on.filter((current) => current !== id) : [...on, id]));
	}

	protected _attach(event: Event): void {
		const input = event.target as HTMLInputElement;
		if (!input.files) return;

		const selected = Array.from(input.files, (file) => ({ id: crypto.randomUUID(), name: file.name }));
		this._files.update((files) => [...files, ...selected]);
		input.value = '';
	}

	protected _remove(id: string): void {
		this._files.update((files) => files.filter((file) => file.id !== id));
	}

	protected _text(message: ChatMessage): string {
		return getMessageText(message);
	}

	protected _command(part: ChatMessagePart): RunCommandPart | null {
		return part.type === 'tool-runCommand' ? (part as RunCommandPart) : null;
	}

	protected _toggle(key: string, open: boolean): void {
		this._open.update((state) => ({ ...state, [key]: open }));
	}

	protected _onInput(event: Event): void {
		this._draft.set((event.target as HTMLTextAreaElement).value);
	}

	/** Enter sends and Shift+Enter adds a line. Enter that confirms an IME composition does neither. */
	protected _onEnter(event: Event, form: HTMLFormElement): void {
		const { shiftKey, isComposing } = event as KeyboardEvent;
		if (shiftKey || isComposing) return;

		event.preventDefault();
		form.requestSubmit();
	}

	protected _submit(event: Event): void {
		event.preventDefault();
		if (!this._canSend()) return;

		const next = this._chat.nextMessage();
		const typed = this._draft();

		if (typed === null && next) {
			void this._chat.sendMessage(next);
		} else {
			const text = (typed ?? '').trim();
			this._typed += 1;
			void this._chat.sendMessage({
				id: `typed-${this._typed}`,
				role: 'user',
				parts: [{ type: 'text', text, state: 'done' }],
			});
		}

		this._draft.set(null);
		this._files.set([]);
	}

	protected _reset(): void {
		if (this._chat.busy()) return;

		this._open.set({});
		this._draft.set(null);
		this._files.set([]);
		this._on.set([]);
		this._chat.setMessages(initialMessages);
	}

	private _scriptedText(): string {
		const next = this._chat.nextMessage();
		return next ? getMessageText(next) : '';
	}
}

export const defaultImports = `
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmMessageImports } from '@spartan-ng/helm/message';
import { HlmMessageScrollerImports } from '@spartan-ng/helm/message-scroller';

@Component({
  imports: [HlmBubbleImports, HlmMessageImports, HlmMessageScrollerImports],
})
`;

export const defaultSkeleton = `
<div hlmMessageScrollerProvider autoScroll>
  <div hlmMessageScroller>
    <div hlmMessageScrollerViewport aria-label="Conversation">
      <div hlmMessageScrollerContent>
        @for (message of messages(); track message.id) {
          <div hlmMessageScrollerItem [messageId]="message.id" [scrollAnchor]="message.role === 'user'">
            <div hlmMessage [align]="message.role === 'user' ? 'end' : 'start'">
              <div hlmMessageContent>
                @if (message.role === 'user') {
                  <div hlmBubble align="end" variant="muted">
                    <div hlmBubbleContent>{{ message.text }}</div>
                  </div>
                } @else {
                  <p>{{ message.text }}</p>
                }
              </div>
            </div>
          </div>
        }
      </div>
    </div>
    <button hlmMessageScrollerButton></button>
  </div>
</div>
`;
