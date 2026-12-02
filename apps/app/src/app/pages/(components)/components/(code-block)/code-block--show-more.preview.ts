import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmCodeBlockImports, injectHighlightedCode } from '@spartan-ng/helm/code-block';

@Component({
	selector: 'spartan-code-block-show-more',
	imports: [HlmCodeBlockImports, HlmButton],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="w-full max-w-md">
			<hlm-code-block>
				<hlm-code-block-header>
					<hlm-code-block-title>chat.component.ts</hlm-code-block-title>
					<hlm-code-block-actions>
						<button hlmCodeBlockCopyButton [value]="_code"></button>
					</hlm-code-block-actions>
				</hlm-code-block-header>
				<pre
					hlmCodeBlockContent
					[id]="_contentId"
					[class]="_expanded() ? 'scroll-fade-y max-h-96' : 'scroll-fade-y max-h-64 overflow-y-hidden'"
				>
					@for (line of _lines(); track $index) {
						<span hlmCodeBlockLine [html]="line"></span>
					}
				</pre>
				<hlm-code-block-footer class="justify-center">
					<button
						hlmBtn
						variant="ghost"
						size="xs"
						[attr.aria-expanded]="_expanded()"
						[attr.aria-controls]="_contentId"
						(click)="_expanded.set(!_expanded())"
					>
						{{ _label() }}
					</button>
				</hlm-code-block-footer>
			</hlm-code-block>
		</div>
	`,
})
export class CodeBlockShowMore {
	protected readonly _contentId = 'code-block-show-more-content';
	protected readonly _expanded = signal(false);
	protected readonly _label = computed(() => (this._expanded() ? 'Show less' : 'Show more'));

	protected readonly _code = `import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatService } from './chat.service';

type Message = { id: number; role: 'user' | 'assistant'; text: string };

@Component({
	selector: 'app-chat',
	imports: [FormsModule],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: \`
		<div class="flex flex-col gap-4">
			@for (message of messages(); track message.id) {
				<p [class.font-medium]="message.role === 'user'">{{ message.text }}</p>
			}
			<form (submit)="send($event)">
				<input name="draft" [(ngModel)]="draft" placeholder="Ask something" />
				<button type="submit" [disabled]="!draft()">Send</button>
			</form>
		</div>
	\`,
})
export class ChatComponent {
	private readonly _chat = inject(ChatService);

	protected readonly draft = signal('');
	protected readonly messages = signal<Message[]>([]);
	protected readonly count = computed(() => this.messages().length);

	protected send(event: Event): void {
		event.preventDefault();
		const text = this.draft().trim();
		if (!text) return;

		this.messages.update((messages) => [...messages, { id: messages.length + 1, role: 'user', text }]);
		this.draft.set('');

		this._chat.stream(text).subscribe((reply) => {
			this.messages.update((messages) => [...messages, { id: messages.length + 1, role: 'assistant', text: reply }]);
		});
	}
}`;

	protected readonly _lines = injectHighlightedCode(
		() => this._code,
		() => 'typescript',
	);
}
