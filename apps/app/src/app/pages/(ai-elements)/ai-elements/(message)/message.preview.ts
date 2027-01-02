import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCheck, lucideCopy, lucideRefreshCcw, lucideThumbsDown, lucideThumbsUp } from '@ng-icons/lucide';
import { Markdown } from '@spartan-ng/app/app/shared/ai/markdown/markdown.example';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmMessageImports } from '@spartan-ng/helm/message';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';

const question = 'How do I add a settings dialog? It should open from the gear icon in the header.';

const answer = `Install Dialog, then open it from the gear button in \`site-header.ts\`.

\`\`\`bash
ng g @spartan-ng/cli:ui dialog
\`\`\`

Wrap the button in a \`hlmDialogTrigger\` and put the settings form in the dialog content. Focus moves into the dialog when it opens, and **Esc** closes it.`;

type Feedback = 'like' | 'dislike';
type Copied = 'question' | 'answer';

@Component({
	selector: 'spartan-message-preview',
	imports: [HlmMessageImports, HlmBubbleImports, HlmButtonImports, HlmTooltipImports, NgIcon, Markdown],
	providers: [provideIcons({ lucideCheck, lucideCopy, lucideRefreshCcw, lucideThumbsDown, lucideThumbsUp })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'mx-auto flex w-full max-w-md flex-col gap-8 py-6 text-sm',
	},
	template: `
		<div hlmMessage align="end">
			<div hlmMessageContent class="gap-2">
				<div hlmBubble align="end" variant="muted">
					<div hlmBubbleContent>{{ _question }}</div>
				</div>
				<div hlmMessageFooter>
					<button
						hlmBtn
						variant="ghost"
						size="icon-sm"
						[hlmTooltip]="_copied() === 'question' ? 'Copied' : 'Copy'"
						[attr.aria-label]="_copied() === 'question' ? 'Copied' : 'Copy'"
						(click)="_copy('question', _question)"
					>
						<ng-icon [name]="_copied() === 'question' ? 'lucideCheck' : 'lucideCopy'" />
					</button>
				</div>
			</div>
		</div>
		<div hlmMessage>
			<div hlmMessageContent class="gap-2" [attr.aria-busy]="_streaming()">
				<spartan-markdown [content]="_reply()" />
				<div hlmMessageFooter class="px-0">
					<button
						hlmBtn
						variant="ghost"
						size="icon-sm"
						[hlmTooltip]="_copied() === 'answer' ? 'Copied' : 'Copy'"
						[attr.aria-label]="_copied() === 'answer' ? 'Copied' : 'Copy'"
						(click)="_copy('answer', _reply())"
					>
						<ng-icon [name]="_copied() === 'answer' ? 'lucideCheck' : 'lucideCopy'" />
					</button>
					<button
						hlmBtn
						variant="ghost"
						size="icon-sm"
						hlmTooltip="Good response"
						aria-label="Good response"
						[attr.aria-pressed]="_feedback() === 'like'"
						(click)="_rate('like')"
					>
						<ng-icon name="lucideThumbsUp" [class.fill-current]="_feedback() === 'like'" />
					</button>
					<button
						hlmBtn
						variant="ghost"
						size="icon-sm"
						hlmTooltip="Bad response"
						aria-label="Bad response"
						[attr.aria-pressed]="_feedback() === 'dislike'"
						(click)="_rate('dislike')"
					>
						<ng-icon name="lucideThumbsDown" [class.fill-current]="_feedback() === 'dislike'" />
					</button>
					<button
						hlmBtn
						variant="ghost"
						size="icon-sm"
						hlmTooltip="Retry"
						aria-label="Retry"
						[disabled]="_streaming()"
						(click)="_retry()"
					>
						<ng-icon name="lucideRefreshCcw" />
					</button>
				</div>
			</div>
		</div>
	`,
})
export class MessagePreview {
	protected readonly _question = question;
	protected readonly _reply = signal(answer);
	protected readonly _streaming = signal(false);
	protected readonly _copied = signal<Copied | null>(null);
	protected readonly _feedback = signal<Feedback | null>(null);

	private _copiedTimer?: ReturnType<typeof setTimeout>;
	private _streamTimer?: ReturnType<typeof setTimeout>;

	constructor() {
		inject(DestroyRef).onDestroy(() => {
			clearTimeout(this._copiedTimer);
			clearTimeout(this._streamTimer);
		});
	}

	protected async _copy(which: Copied, text: string): Promise<void> {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			// The clipboard can be missing or blocked. Do not claim the text was copied.
			return;
		}

		this._copied.set(which);
		clearTimeout(this._copiedTimer);
		this._copiedTimer = setTimeout(() => this._copied.set(null), 2000);
	}

	protected _rate(value: Feedback): void {
		this._feedback.update((current) => (current === value ? null : value));
	}

	/** Runs the reply again: it streams in word by word, so the Markdown is rendered while it is unfinished. */
	protected _retry(): void {
		if (this._streaming()) return;

		const words = answer.split(/(?<= )/);
		let shown = 0;

		this._feedback.set(null);
		this._reply.set('');
		this._streaming.set(true);

		const step = () => {
			shown += 1;
			this._reply.set(words.slice(0, shown).join(''));

			if (shown < words.length) {
				this._streamTimer = setTimeout(step, 30);
			} else {
				this._streaming.set(false);
			}
		};
		this._streamTimer = setTimeout(step, 30);
	}
}

export const defaultImports = `
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCopy } from '@ng-icons/lucide';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmMessageImports } from '@spartan-ng/helm/message';
import { HlmTooltipImports } from '@spartan-ng/helm/tooltip';

@Component({
  imports: [HlmBubbleImports, HlmButtonImports, HlmMessageImports, HlmTooltipImports, NgIcon],
  providers: [provideIcons({ lucideCopy })],
})
`;

export const defaultSkeleton = `
<div hlmMessage align="end">
  <div hlmMessageContent>
    <div hlmBubble align="end" variant="muted">
      <div hlmBubbleContent>How do I add a settings dialog?</div>
    </div>
  </div>
</div>
<div hlmMessage>
  <div hlmMessageContent class="gap-2">
    <p>Install Dialog, then open it from the gear button.</p>
    <div hlmMessageFooter>
      <button hlmBtn variant="ghost" size="icon-sm" hlmTooltip="Copy" aria-label="Copy">
        <ng-icon name="lucideCopy" />
      </button>
    </div>
  </div>
</div>
`;
