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
import { defaultImports, defaultSkeleton, SuggestionPreview } from './suggestion.preview';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Suggestion' },
	meta: metaWith('spartan/ui - Suggestion', 'A short prompt you can send to the agent in one click.'),
	title: 'spartan/ui - Suggestion',
};

@Component({
	selector: 'spartan-suggestion',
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
		SuggestionPreview,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Suggestion"
				lead="A short prompt you can send to the agent in one click."
				showThemeToggle
			/>

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab align="start">
					<spartan-suggestion-preview />
				</div>
				<spartan-code secondTab [code]="_defaultCode()" />
			</spartan-tabs>

			<p class="${hlmP}">
				Suggestion is a prompt you send without typing. Each one is a
				<a class="${link}" routerLink="/components/button">Button</a>
				with the prompt as its label. Put a row of them above the
				<a class="${link}" routerLink="/ai-elements/prompt-input">Prompt Input</a>
				field.
			</p>

			<spartan-section-sub-heading id="installation">Installation</spartan-section-sub-heading>
			<spartan-cli-tabs class="mt-4" [nxCode]="_nxInstall" [ngCode]="_ngInstall" />

			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<div class="space-y-4">
				<spartan-code [code]="_imports" />
				<spartan-code [code]="_skeleton" />
			</div>

			<spartan-section-sub-heading id="scrolling">Scrolling</spartan-section-sub-heading>
			<p class="${hlmP}">
				The row scrolls sideways when the suggestions do not fit. The
				<a class="${link}" routerLink="/documentation/scroll-fade">scroll-fade-x</a>
				utility fades the edge that has more to show, and
				<code class="${hlmCode}">shrink-0</code>
				keeps each label on one line. Because a button is a native element, every suggestion can be reached with Tab and
				sent with Enter or Space.
			</p>

			<spartan-section-sub-heading id="ai-sdk">AI SDK</spartan-section-sub-heading>
			<p class="${hlmP}">The label is the message, so send it as it is.</p>
			<spartan-code class="mt-4" [code]="_aiSdkCode" />

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="/ai-elements/tool" label="Tool" />
				<spartan-page-bottom-nav-link direction="previous" href="/ai-elements/reasoning" label="Reasoning" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class SuggestionPage {
	constructor() {
		injectComponentDocs();
	}

	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('ai-elements-suggestion');
	protected readonly _defaultCode = computed(() => this._snippets()['default']);
	protected readonly _imports = defaultImports;
	protected readonly _skeleton = defaultSkeleton;
	protected readonly _nxInstall = `npx nx g @spartan-ng/cli:ui button`;
	protected readonly _ngInstall = `ng g @spartan-ng/cli:ui button`;
	protected readonly _aiSdkCode = `
import { Chat } from '@ai-sdk/angular';

protected readonly _chat = new Chat({});

protected _send(suggestion: string) {
  void this._chat.sendMessage({ text: suggestion });
}
`;
}
