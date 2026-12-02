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
import { defaultImports, defaultSkeleton, MessagePreview } from './message.preview';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Message' },
	meta: metaWith('spartan/ui - Message', 'One turn: the question from the person and the reply with its actions.'),
	title: 'spartan/ui - Message',
};

@Component({
	selector: 'spartan-message',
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
		MessagePreview,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Message"
				lead="One turn: the question from the person and the reply with its actions."
				showThemeToggle
			/>

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab align="start">
					<spartan-message-preview />
				</div>
				<spartan-code secondTab [code]="_defaultCode()" />
			</spartan-tabs>

			<p class="${hlmP}">
				Use Message for one turn in a thread. The question from the person is a
				<a class="${link}" routerLink="/components/bubble">Bubble</a>
				on a
				<a class="${link}" routerLink="/components/message">Message</a>
				that is aligned to the end. The reply is Markdown on a Message, with its actions below.
			</p>

			<spartan-section-sub-heading id="installation">Installation</spartan-section-sub-heading>
			<spartan-cli-tabs class="mt-4" [nxCode]="_nxInstall" [ngCode]="_ngInstall" />

			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<div class="space-y-4">
				<spartan-code [code]="_imports" />
				<spartan-code [code]="_skeleton" />
			</div>

			<spartan-section-sub-heading id="actions">Actions</spartan-section-sub-heading>
			<p class="${hlmP}">
				<code class="${hlmCode}">hlmMessageFooter</code>
				holds the actions and follows the alignment of the message. Use ghost icon buttons, and give each one a tooltip
				and an
				<code class="${hlmCode}">aria-label</code>
				attribute.
			</p>
			<ul class="${hlmP} list-disc space-y-2 ps-6">
				<li>
					Copy writes the reply to the clipboard and shows a check for two seconds. If the clipboard refuses, nothing
					says it was copied.
				</li>
				<li>
					Good response and Bad response are toggles. Set
					<code class="${hlmCode}">aria-pressed</code>
					so screen readers announce the state.
				</li>
				<li>Retry runs the turn again. Disable it while the reply is streaming.</li>
			</ul>
			<p class="${hlmP}">
				Edit on the turn of the person depends on your app, because it puts the text back in your
				<a class="${link}" routerLink="/ai-elements/prompt-input">Prompt Input</a>
				field. It is not part of this demo.
			</p>

			<spartan-section-sub-heading id="markdown">Markdown</spartan-section-sub-heading>
			<p class="${hlmP}">
				The reply streams as Markdown. The helper below uses
				<a class="${link}" href="https://www.npmjs.com/package/remend" target="_blank" rel="noreferrer">remend</a>
				to close unfinished syntax and
				<a class="${link}" href="https://marked.js.org" target="_blank" rel="noreferrer">marked</a>
				to split the text into blocks. Fenced code goes to a
				<a class="${link}" routerLink="/components/code-block">Code Block</a>
				with a copy button. Everything else is bound to
				<code class="${hlmCode}">innerHTML</code>
				and sanitised by Angular, so scripts and
				<code class="${hlmCode}">javascript:</code>
				links never reach the page. Use
				<a class="${link}" routerLink="/typeset">Typeset</a>
				to style headings, lists and tables.
			</p>
			<spartan-code class="mt-4" [code]="_markdownInstall" />
			<spartan-code class="mt-4" [code]="_markdownCode()" />

			<spartan-section-sub-heading id="ai-sdk">AI SDK</spartan-section-sub-heading>
			<p class="${hlmP}">
				Branch on the role of the message. The turn of the person is the bubble. The turn of the agent is the reply, and
				<code class="${hlmCode}">regenerate</code>
				with the message id runs it again.
			</p>
			<spartan-code class="mt-4" [code]="_aiSdkCode" />

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link direction="previous" href="/ai-elements/confirmation" label="Confirmation" />
				<spartan-page-bottom-nav-link href="/ai-elements/prompt-input" label="Prompt Input" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class MessagePage {
	constructor() {
		injectComponentDocs();
	}

	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('ai-elements-message');
	protected readonly _defaultCode = computed(() => this._snippets()['default']);
	protected readonly _markdownInstall = 'npm install marked remend';
	private readonly _markdownSnippets = inject(PrimitiveSnippetsService).getSnippets('ai-elements-markdown');
	protected readonly _markdownCode = computed(() => this._markdownSnippets()['default']);
	protected readonly _imports = defaultImports;
	protected readonly _skeleton = defaultSkeleton;
	protected readonly _nxInstall = `npx nx g @spartan-ng/cli:ui message
npx nx g @spartan-ng/cli:ui bubble
npx nx g @spartan-ng/cli:ui button
npx nx g @spartan-ng/cli:ui tooltip
npx nx g @spartan-ng/cli:ui code-block`;
	protected readonly _ngInstall = `ng g @spartan-ng/cli:ui message
ng g @spartan-ng/cli:ui bubble
ng g @spartan-ng/cli:ui button
ng g @spartan-ng/cli:ui tooltip
ng g @spartan-ng/cli:ui code-block`;
	protected readonly _aiSdkCode = `
import { Chat } from '@ai-sdk/angular';

protected readonly _chat = new Chat({});

protected _retry(messageId: string) {
  void this._chat.regenerate({ messageId });
}
`;
}
