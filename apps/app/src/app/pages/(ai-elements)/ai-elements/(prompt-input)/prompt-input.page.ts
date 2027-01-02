import type { RouteMeta } from '@analogjs/router';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { injectComponentDocs } from '@spartan-ng/app/app/core/services/component-docs';
import { PrimitiveSnippetsService } from '@spartan-ng/app/app/core/services/primitive-snippets.service';
import { Code } from '@spartan-ng/app/app/shared/code/code';
import { CodePreview } from '@spartan-ng/app/app/shared/code/code-preview';
import { MainSection } from '@spartan-ng/app/app/shared/layout/main-section';
import { PageBottomNav } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav';
import { PageBottomNavLink } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav-link';
import { PageNav } from '@spartan-ng/app/app/shared/layout/page-nav/page-nav';
import { SectionIntro } from '@spartan-ng/app/app/shared/layout/section-intro';
import { SectionSubHeading } from '@spartan-ng/app/app/shared/layout/section-sub-heading';
import { Tabs } from '@spartan-ng/app/app/shared/layout/tabs';
import { TabsCli } from '@spartan-ng/app/app/shared/layout/tabs-cli';
import { metaWith } from '@spartan-ng/app/app/shared/meta/meta.util';
import { link } from '@spartan-ng/app/app/shared/typography/link';
import { hlmCode, hlmP } from '@spartan-ng/helm/typography';
import { defaultImports, defaultSkeleton, PromptInputPreview } from './prompt-input.preview';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Prompt Input' },
	meta: metaWith('spartan/ui - Prompt Input', 'A message field with attachments and a send button.'),
	title: 'spartan/ui - Prompt Input',
};

@Component({
	selector: 'spartan-prompt-input',
	imports: [
		MainSection,
		Code,
		CodePreview,
		SectionIntro,
		SectionSubHeading,
		Tabs,
		TabsCli,
		PageNav,
		PageBottomNav,
		PageBottomNavLink,
		RouterLink,
		PromptInputPreview,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Prompt Input"
				lead="A message field with attachments and a send button."
				showThemeToggle
			/>

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-prompt-input-preview />
				</div>
				<spartan-code secondTab [code]="_defaultCode()" />
			</spartan-tabs>

			<p class="${hlmP}">
				Prompt Input is the field the person types into to message the agent. It is an
				<a class="${link}" routerLink="/components/input-group">Input Group</a>
				with a textarea, an attach button, menus for the model and effort, and a send button. Attached files show as
				<a class="${link}" routerLink="/components/attachment">Attachment</a>
				chips above the text.
			</p>

			<spartan-section-sub-heading id="installation">Installation</spartan-section-sub-heading>
			<spartan-cli-tabs class="mt-4" [nxCode]="_nxInstall" [ngCode]="_ngInstall" />

			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<div class="space-y-4">
				<spartan-code [code]="_imports" />
				<spartan-code [code]="_skeleton" />
			</div>

			<spartan-section-sub-heading id="attachments">Attachments</spartan-section-sub-heading>
			<p class="${hlmP}">
				The attach button opens a hidden file input. Show each file as an
				<a class="${link}" routerLink="/components/attachment">Attachment</a>
				in an addon with
				<code class="${hlmCode}">align="block-start"</code>
				and add a button to remove it.
			</p>
			<spartan-code class="mt-4" [code]="_attachmentsCode" />

			<spartan-section-sub-heading id="model-and-effort">Model and Effort</spartan-section-sub-heading>
			<p class="${hlmP}">
				Put the two
				<a class="${link}" routerLink="/components/dropdown-menu">Dropdown Menu</a>
				triggers in the
				<code class="${hlmCode}">block-end</code>
				addon, between the attach and send buttons. Move
				<code class="${hlmCode}">ms-auto</code>
				from the send button to the first menu trigger, so both menus sit next to the send button. Set
				<code class="${hlmCode}">[keepOpen]="false"</code>
				on each radio item so a menu closes once a choice is made.
			</p>

			<spartan-section-sub-heading id="keyboard">Keyboard</spartan-section-sub-heading>
			<p class="${hlmP}">
				Enter sends the message. Shift+Enter adds a new line. While an input method is composing text, Enter confirms
				the composition instead of sending.
			</p>
			<spartan-code class="mt-4" [code]="_keyboardCode" />

			<spartan-section-sub-heading id="ai-sdk">AI SDK</spartan-section-sub-heading>
			<p class="${hlmP}">
				With
				<a class="${link}" href="https://ai-sdk.dev" target="_blank" rel="noreferrer">AI SDK</a>
				you send the text together with the
				<code class="${hlmCode}">FileList</code>
				from the file input. Keep the input's value until you send, instead of clearing it after each selection.
			</p>
			<spartan-code class="mt-4" [code]="_aiSdkCode" />

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="/ai-elements/reasoning" label="Reasoning" />
				<spartan-page-bottom-nav-link direction="previous" href="/ai-elements/confirmation" label="Confirmation" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class PromptInputPage {
	constructor() {
		injectComponentDocs();
	}

	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('ai-elements-prompt-input');
	protected readonly _defaultCode = computed(() => this._snippets()['default']);
	protected readonly _imports = defaultImports;
	protected readonly _skeleton = defaultSkeleton;
	protected readonly _nxInstall = `npx nx g @spartan-ng/cli:ui input-group
npx nx g @spartan-ng/cli:ui attachment
npx nx g @spartan-ng/cli:ui dropdown-menu`;
	protected readonly _ngInstall = `ng g @spartan-ng/cli:ui input-group
ng g @spartan-ng/cli:ui attachment
ng g @spartan-ng/cli:ui dropdown-menu`;
	protected readonly _attachmentsCode = `
<input #fileInput type="file" multiple class="sr-only" tabindex="-1" aria-hidden="true" (change)="attach($event)" />

<hlm-input-group-addon align="block-start" class="flex-wrap">
  @for (file of files(); track file.id) {
    <div hlmAttachment size="sm">
      <div hlmAttachmentMedia>
        <ng-icon name="lucideFileText" />
      </div>
      <div hlmAttachmentContent>
        <span hlmAttachmentTitle>{{ file.name }}</span>
      </div>
      <div hlmAttachmentActions>
        <button hlmAttachmentAction [attr.aria-label]="'Remove ' + file.name" (click)="remove(file.id)">
          <ng-icon name="lucideX" />
        </button>
      </div>
    </div>
  }
</hlm-input-group-addon>
`;
	protected readonly _keyboardCode = `
// <textarea hlmInputGroupTextarea (keydown.enter)="onEnter($event, form)"></textarea>
protected onEnter(event: Event, form: HTMLFormElement) {
  const { shiftKey, isComposing } = event as KeyboardEvent;
  if (shiftKey || isComposing) return;

  event.preventDefault();
  form.requestSubmit();
}
`;
	protected readonly _aiSdkCode = `
import { Chat } from '@ai-sdk/angular';

protected readonly _chat = new Chat({});

protected send(fileInput: HTMLInputElement) {
  void this._chat.sendMessage({ text: this.text(), files: fileInput.files ?? undefined });
}
`;
}
