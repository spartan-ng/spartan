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
import { ChatPreview, defaultImports, defaultSkeleton } from './chat.preview';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Chat' },
	meta: metaWith('spartan/ui - Chat', 'The thread. Message Scroller keeps your place while the reply streams.'),
	title: 'spartan/ui - Chat',
};

@Component({
	selector: 'spartan-chat',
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
		ChatPreview,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Chat"
				lead="The thread. Message Scroller keeps your place while the reply streams."
				showThemeToggle
			/>

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab align="start">
					<spartan-chat-preview />
				</div>
				<spartan-code secondTab [code]="_defaultCode()" />
			</spartan-tabs>

			<p class="${hlmP}">
				Chat is the whole thread. A
				<a class="${link}" routerLink="/components/message-scroller">Message Scroller</a>
				holds one
				<a class="${link}" routerLink="/ai-elements/message">Message</a>
				per turn, and the
				<a class="${link}" routerLink="/ai-elements/prompt-input">Prompt Input</a>
				sits below it. The steps of the agent inside a reply are built on
				<a class="${link}" routerLink="/ai-elements/reasoning">Reasoning</a>
				and
				<a class="${link}" routerLink="/ai-elements/tool">Tool</a>
				lines.
			</p>

			<spartan-section-sub-heading id="installation">Installation</spartan-section-sub-heading>
			<spartan-cli-tabs class="mt-4" [nxCode]="_nxInstall" [ngCode]="_ngInstall" />

			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<div class="space-y-4">
				<spartan-code [code]="_imports" />
				<spartan-code [code]="_skeleton" />
			</div>
			<p class="${hlmP}">
				Put
				<code class="${hlmCode}">scrollAnchor</code>
				on the turn of the person, so a new question scrolls to the top while the reply streams in below it. Set
				<code class="${hlmCode}">autoScroll</code>
				on the provider to follow the reply while the person stays at the end of the thread. The enter animation of a
				turn is a CSS animation that only runs when the person allows motion.
			</p>

			<spartan-section-sub-heading id="ai-sdk">AI SDK</spartan-section-sub-heading>
			<p class="${hlmP}">
				The messages of the chat are the list to loop over, and its status tells you when a reply is still streaming.
				Mark the thread as busy while it is, so screen readers wait for the reply to finish.
			</p>
			<spartan-code class="mt-4" [code]="_aiSdkCode" />

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="/ai-elements/confirmation" label="Confirmation" />
				<spartan-page-bottom-nav-link direction="previous" href="/ai-elements" label="AI Elements" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class ChatPage {
	constructor() {
		injectComponentDocs();
	}

	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('ai-elements-chat');
	protected readonly _defaultCode = computed(() => this._snippets()['default']);
	protected readonly _imports = defaultImports;
	protected readonly _skeleton = defaultSkeleton;
	protected readonly _nxInstall = `npx nx g @spartan-ng/cli:ui message-scroller
npx nx g @spartan-ng/cli:ui message
npx nx g @spartan-ng/cli:ui bubble
npx nx g @spartan-ng/cli:ui input-group`;
	protected readonly _ngInstall = `ng g @spartan-ng/cli:ui message-scroller
ng g @spartan-ng/cli:ui message
ng g @spartan-ng/cli:ui bubble
ng g @spartan-ng/cli:ui input-group`;
	protected readonly _aiSdkCode = `
import { Chat } from '@ai-sdk/angular';

protected readonly _chat = new Chat({});

// Template: loop over _chat.messages and set aria-busy while a reply streams.
protected readonly _busy = computed(() => this._chat.status === 'submitted' || this._chat.status === 'streaming');
`;
}
