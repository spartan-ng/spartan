import { ChangeDetectionStrategy, Component } from '@angular/core';
import { HlmCodeBlockImports, injectHighlightedCode } from '@spartan-ng/helm/code-block';
import { HlmTabsImports } from '@spartan-ng/helm/tabs';

@Component({
	selector: 'spartan-code-block-tabs',
	imports: [HlmCodeBlockImports, HlmTabsImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<div class="w-full max-w-md">
			<hlm-tabs tab="service" class="w-full">
				<hlm-tabs-list aria-label="Files" class="mb-2">
					<button hlmTabsTrigger="service">chat.service.ts</button>
					<button hlmTabsTrigger="component">chat.component.ts</button>
					<button hlmTabsTrigger="template">chat.component.html</button>
				</hlm-tabs-list>

				<div hlmTabsContent="service">
					<hlm-code-block>
						<hlm-code-block-header>
							<hlm-code-block-title>app/chat/chat.service.ts</hlm-code-block-title>
							<hlm-code-block-actions>
								<button hlmCodeBlockCopyButton [value]="_service"></button>
							</hlm-code-block-actions>
						</hlm-code-block-header>
						<pre hlmCodeBlockContent>
							@for (line of _serviceLines(); track $index) {
								<span hlmCodeBlockLine [html]="line"></span>
							}
						</pre>
					</hlm-code-block>
				</div>

				<div hlmTabsContent="component">
					<hlm-code-block>
						<hlm-code-block-header>
							<hlm-code-block-title>app/chat/chat.component.ts</hlm-code-block-title>
							<hlm-code-block-actions>
								<button hlmCodeBlockCopyButton [value]="_component"></button>
							</hlm-code-block-actions>
						</hlm-code-block-header>
						<pre hlmCodeBlockContent>
							@for (line of _componentLines(); track $index) {
								<span hlmCodeBlockLine [html]="line"></span>
							}
						</pre>
					</hlm-code-block>
				</div>

				<div hlmTabsContent="template">
					<hlm-code-block>
						<hlm-code-block-header>
							<hlm-code-block-title>app/chat/chat.component.html</hlm-code-block-title>
							<hlm-code-block-actions>
								<button hlmCodeBlockCopyButton [value]="_template"></button>
							</hlm-code-block-actions>
						</hlm-code-block-header>
						<pre hlmCodeBlockContent>
							@for (line of _templateLines(); track $index) {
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
	protected readonly _service = `import { Injectable, signal } from '@angular/core';

export type Message = { id: number; role: 'user' | 'assistant'; text: string };

@Injectable({ providedIn: 'root' })
export class ChatService {
	readonly messages = signal<Message[]>([]);
	private _nextId = 0;

	async send(text: string): Promise<void> {
		this.messages.update((messages) => [...messages, { id: ++this._nextId, role: 'user', text }]);

		const response = await fetch('/api/chat', {
			method: 'POST',
			headers: { 'content-type': 'application/json' },
			body: JSON.stringify({ prompt: text }),
		});

		if (!response.body) return;

		const reader = response.body.getReader();
		const decoder = new TextDecoder();
		const replyId = ++this._nextId;
		let reply = '';

		this.messages.update((messages) => [...messages, { id: replyId, role: 'assistant', text: '' }]);

		for (;;) {
			const { done, value } = await reader.read();
			if (done) break;

			reply += decoder.decode(value, { stream: true });
			this.messages.update((messages) =>
				messages.map((message) => (message.id === replyId ? { ...message, text: reply } : message)),
			);
		}
	}
}`;

	protected readonly _component = `import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ChatService } from './chat.service';

@Component({
	selector: 'app-chat',
	imports: [FormsModule],
	templateUrl: './chat.component.html',
	changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChatComponent {
	protected readonly _chat = inject(ChatService);
	protected readonly _draft = signal('');

	protected _send(event: Event): void {
		event.preventDefault();
		const text = this._draft().trim();
		if (!text) return;

		this._draft.set('');
		void this._chat.send(text);
	}
}`;

	protected readonly _template = `@for (message of _chat.messages(); track message.id) {
	<p>{{ message.text }}</p>
}

<form (submit)="_send($event)">
	<input name="draft" [ngModel]="_draft()" (ngModelChange)="_draft.set($event)" />
	<button type="submit">Send</button>
</form>`;

	protected readonly _serviceLines = injectHighlightedCode(
		() => this._service,
		() => 'typescript',
	);
	protected readonly _componentLines = injectHighlightedCode(
		() => this._component,
		() => 'typescript',
	);
	protected readonly _templateLines = injectHighlightedCode(
		() => this._template,
		() => 'html',
	);
}
