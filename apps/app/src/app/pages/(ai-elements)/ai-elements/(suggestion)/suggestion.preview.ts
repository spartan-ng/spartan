import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowUp, lucidePlus } from '@ng-icons/lucide';
import { HlmBubbleImports } from '@spartan-ng/helm/bubble';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';
import { HlmMessageImports } from '@spartan-ng/helm/message';

const suggestions = [
	'Add a dark mode toggle',
	'Fix the failing build',
	'Write tests for the form',
	'Upgrade to Angular 21',
	'Add a loading state',
	'Find unused dependencies',
];

const replies: Record<string, string> = {
	'Add a dark mode toggle': 'Added a theme toggle to the site header. It switches the dark class on the document.',
	'Fix the failing build': 'The build failed on a missing import in app.ts. I added it and the build passes.',
	'Write tests for the form':
		'Added four tests in signup-form.spec.ts. They cover the empty, invalid and valid states.',
	'Upgrade to Angular 21':
		'Ran ng update and bumped the packages. Two templates needed the new control flow, so I migrated them.',
	'Add a loading state': 'Added a skeleton to the dashboard route. It shows while the data loads.',
	'Find unused dependencies':
		'Three packages are not imported anywhere: lodash, moment and classnames. Should I remove them?',
};

const fallback = 'This demo only knows the suggestions. Pick one.';

@Component({
	selector: 'spartan-suggestion-preview',
	imports: [HlmButtonImports, HlmInputGroupImports, HlmMessageImports, HlmBubbleImports, NgIcon],
	providers: [provideIcons({ lucideArrowUp, lucidePlus })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'mx-auto flex w-full max-w-lg flex-col gap-6 py-6 text-sm',
	},
	template: `
		@if (_turn(); as turn) {
			<div class="flex flex-col gap-4" aria-live="polite">
				<div hlmMessage align="end">
					<div hlmMessageContent>
						<div hlmBubble align="end" variant="muted">
							<div hlmBubbleContent>{{ turn.prompt }}</div>
						</div>
					</div>
				</div>
				<div hlmMessage>
					<div hlmMessageContent>
						<p>{{ turn.reply }}</p>
					</div>
				</div>
			</div>
		}
		<div class="flex flex-col gap-2">
			<div class="no-scrollbar scroll-fade-x flex gap-2 overflow-x-auto overscroll-x-contain">
				@for (suggestion of _suggestions; track suggestion) {
					<button hlmBtn variant="outline" size="sm" class="shrink-0" (click)="_send(suggestion)">
						{{ suggestion }}
					</button>
				}
			</div>
			<form #form (submit)="_submit($event)">
				<hlm-input-group>
					<textarea
						hlmInputGroupTextarea
						class="p-3"
						aria-label="Message"
						placeholder="Ask the agent to change your code..."
						[value]="_text()"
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
							aria-label="Attach files"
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
			</form>
		</div>
	`,
})
export class SuggestionPreview {
	protected readonly _suggestions = suggestions;
	protected readonly _text = signal('');
	protected readonly _turn = signal<{ prompt: string; reply: string } | null>(null);
	protected readonly _canSend = computed(() => this._text().trim().length > 0);

	/** A suggestion sends its label as is. Whatever the person was typing stays in the field. */
	protected _send(prompt: string): void {
		this._turn.set({ prompt, reply: replies[prompt] ?? fallback });
	}

	protected _onInput(event: Event): void {
		this._text.set((event.target as HTMLTextAreaElement).value);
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

		this._send(this._text().trim());
		this._text.set('');
	}
}

export const defaultImports = `
import { HlmButtonImports } from '@spartan-ng/helm/button';

@Component({
  imports: [HlmButtonImports],
})
`;

export const defaultSkeleton = `
<div class="no-scrollbar scroll-fade-x flex gap-2 overflow-x-auto overscroll-x-contain">
  @for (suggestion of suggestions; track suggestion) {
    <button hlmBtn variant="outline" size="sm" class="shrink-0" (click)="send(suggestion)">
      {{ suggestion }}
    </button>
  }
</div>
`;
