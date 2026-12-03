import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowUp, lucideChevronDown, lucideFileText, lucidePlus, lucideX } from '@ng-icons/lucide';
import { HlmAttachmentImports } from '@spartan-ng/helm/attachment';
import { HlmDropdownMenuImports } from '@spartan-ng/helm/dropdown-menu';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';

type AttachmentFile = { id: string; name: string };

const providers = [
	{
		name: 'OpenAI',
		models: [
			{ id: 'gpt-5', name: 'GPT-5' },
			{ id: 'gpt-5-mini', name: 'GPT-5 mini' },
		],
	},
	{
		name: 'Anthropic',
		models: [
			{ id: 'claude-sonnet-4-5', name: 'Claude Sonnet 4.5' },
			{ id: 'claude-haiku-4-5', name: 'Claude Haiku 4.5' },
		],
	},
];

const models = providers.flatMap((provider) => provider.models);

const efforts = [
	{ id: 'low', name: 'Low' },
	{ id: 'medium', name: 'Medium' },
	{ id: 'high', name: 'High' },
];

@Component({
	selector: 'spartan-prompt-input-preview',
	imports: [HlmInputGroupImports, HlmAttachmentImports, HlmDropdownMenuImports, NgIcon],
	providers: [provideIcons({ lucideArrowUp, lucideChevronDown, lucideFileText, lucidePlus, lucideX })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: 'mx-auto block w-full max-w-lg py-6',
	},
	template: `
		<form #form (submit)="_submit($event)">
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
				@if (_files().length > 0) {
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
					</hlm-input-group-addon>
				}
				<textarea
					hlmInputGroupTextarea
					class="p-3"
					placeholder="Ask the agent to change your code..."
					[value]="_text()"
					(input)="_onInput($event)"
					(keydown.enter)="_onEnter($event, form)"
				></textarea>
				<hlm-input-group-addon align="block-end">
					<button
						hlmInputGroupButton
						size="icon-sm"
						variant="outline"
						class="rounded-full"
						aria-label="Attach files"
						(click)="fileInput.click()"
					>
						<ng-icon name="lucidePlus" />
					</button>
					<button
						hlmInputGroupButton
						size="sm"
						variant="outline"
						class="ms-auto"
						align="start"
						[attr.aria-label]="'Model: ' + _currentModel().name"
						[hlmDropdownMenuTrigger]="modelMenu"
					>
						{{ _currentModel().name }}
						<ng-icon name="lucideChevronDown" />
					</button>
					<button
						hlmInputGroupButton
						size="sm"
						variant="outline"
						align="start"
						[attr.aria-label]="'Effort: ' + _currentEffort().name"
						[hlmDropdownMenuTrigger]="effortMenu"
					>
						<span class="text-muted-foreground">Effort</span>
						{{ _currentEffort().name }}
						<ng-icon name="lucideChevronDown" />
					</button>
					<button
						hlmInputGroupButton
						type="submit"
						size="icon-sm"
						variant="default"
						class="rounded-full"
						aria-label="Send"
						[disabled]="!_canSend()"
					>
						<ng-icon name="lucideArrowUp" />
					</button>
				</hlm-input-group-addon>
			</hlm-input-group>
		</form>

		<ng-template #modelMenu>
			<hlm-dropdown-menu class="w-48">
				@for (provider of _providers; track provider.name) {
					@if (!$first) {
						<hlm-dropdown-menu-separator />
					}
					<hlm-dropdown-menu-group>
						<hlm-dropdown-menu-label>{{ provider.name }}</hlm-dropdown-menu-label>
						@for (item of provider.models; track item.id) {
							<button
								hlmDropdownMenuRadio
								[keepOpen]="false"
								[checked]="_model() === item.id"
								(triggered)="_model.set(item.id)"
							>
								{{ item.name }}
								<hlm-dropdown-menu-radio-indicator />
							</button>
						}
					</hlm-dropdown-menu-group>
				}
			</hlm-dropdown-menu>
		</ng-template>

		<ng-template #effortMenu>
			<hlm-dropdown-menu class="w-36">
				<hlm-dropdown-menu-group>
					<hlm-dropdown-menu-label>Effort</hlm-dropdown-menu-label>
					@for (item of _efforts; track item.id) {
						<button
							hlmDropdownMenuRadio
							[keepOpen]="false"
							[checked]="_effort() === item.id"
							(triggered)="_effort.set(item.id)"
						>
							{{ item.name }}
							<hlm-dropdown-menu-radio-indicator />
						</button>
					}
				</hlm-dropdown-menu-group>
			</hlm-dropdown-menu>
		</ng-template>
	`,
})
export class PromptInputPreview {
	protected readonly _providers = providers;
	protected readonly _efforts = efforts;

	protected readonly _text = signal('');
	protected readonly _files = signal<AttachmentFile[]>([]);
	protected readonly _model = signal(models[0].id);
	protected readonly _effort = signal(efforts[1].id);

	protected readonly _currentModel = computed(() => models.find((item) => item.id === this._model()) ?? models[0]);
	protected readonly _currentEffort = computed(() => efforts.find((item) => item.id === this._effort()) ?? efforts[1]);
	protected readonly _canSend = computed(() => this._text().trim().length > 0);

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

		this._text.set('');
		this._files.set([]);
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
}

export const defaultImports = `
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideArrowUp, lucidePlus } from '@ng-icons/lucide';
import { HlmInputGroupImports } from '@spartan-ng/helm/input-group';

@Component({
  imports: [HlmInputGroupImports, NgIcon],
  providers: [provideIcons({ lucideArrowUp, lucidePlus })],
})
`;

export const defaultSkeleton = `
<form #form (submit)="submit($event)">
  <input #fileInput type="file" multiple class="sr-only" tabindex="-1" aria-hidden="true" />
  <hlm-input-group>
    <textarea hlmInputGroupTextarea class="p-3" placeholder="Ask the agent to change your code..."></textarea>
    <hlm-input-group-addon align="block-end">
      <button
        hlmInputGroupButton
        size="icon-sm"
        variant="outline"
        class="rounded-full"
        aria-label="Attach files"
        (click)="fileInput.click()"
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
        [disabled]="!canSend()"
      >
        <ng-icon name="lucideArrowUp" />
      </button>
    </hlm-input-group-addon>
  </hlm-input-group>
</form>
`;
