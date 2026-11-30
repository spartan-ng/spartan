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
import { ConfirmationPreview, defaultImports, defaultSkeleton } from './confirmation.preview';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Confirmation' },
	meta: metaWith('spartan/ui - Confirmation', 'Asks for approval before a tool runs.'),
	title: 'spartan/ui - Confirmation',
};

@Component({
	selector: 'spartan-confirmation',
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
		ConfirmationPreview,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section spartanMainSection>
			<spartan-section-intro name="Confirmation" lead="Asks for approval before a tool runs." showThemeToggle />

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab align="start">
					<spartan-confirmation-preview />
				</div>
				<spartan-code secondTab [code]="_defaultCode()" />
			</spartan-tabs>

			<p class="${hlmP}">
				Confirmation asks the person for a yes or no before a tool runs. The question is an
				<a class="${link}" routerLink="/components/item">Item</a>
				with Deny and Approve buttons. Once the person answers, the call becomes a
				<a class="${link}" routerLink="/ai-elements/tool">Tool</a>
				line.
			</p>

			<spartan-section-sub-heading id="installation">Installation</spartan-section-sub-heading>
			<spartan-cli-tabs class="mt-4" [nxCode]="_nxInstall" [ngCode]="_ngInstall" />

			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<div class="space-y-4">
				<spartan-code [code]="_imports" />
				<spartan-code [code]="_skeleton" />
			</div>

			<spartan-section-sub-heading id="ai-sdk">AI SDK</spartan-section-sub-heading>
			<p class="${hlmP}">
				With
				<a class="${link}" href="https://ai-sdk.dev" target="_blank" rel="noreferrer">AI SDK</a>
				you answer with the approval id while the part is
				<code class="${hlmCode}">approval-requested</code>
				and pass
				<code class="${hlmCode}">sendAutomaticallyWhen</code>
				so the chat continues once every approval has an answer. Approve streams the tool output and Deny streams
				<code class="${hlmCode}">output-denied</code>
				as its state. Either way, the part becomes a
				<a class="${link}" routerLink="/ai-elements/tool" fragment="approval">Tool</a>
				line.
			</p>
			<spartan-code class="mt-4" [code]="_aiSdkCode" />

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="/ai-elements/prompt-input" label="Prompt Input" />
				<spartan-page-bottom-nav-link direction="previous" href="/ai-elements" label="AI Elements" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class ConfirmationPage {
	constructor() {
		injectComponentDocs();
	}

	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('ai-elements-confirmation');
	protected readonly _defaultCode = computed(() => this._snippets()['default']);
	protected readonly _imports = defaultImports;
	protected readonly _skeleton = defaultSkeleton;
	protected readonly _nxInstall = `npx nx g @spartan-ng/cli:ui item
npx nx g @spartan-ng/cli:ui button`;
	protected readonly _ngInstall = `ng g @spartan-ng/cli:ui item
ng g @spartan-ng/cli:ui button`;
	protected readonly _aiSdkCode = `
import { Chat } from '@ai-sdk/angular';
import { lastAssistantMessageIsCompleteWithApprovalResponses } from 'ai';

protected readonly _chat = new Chat({
  sendAutomaticallyWhen: lastAssistantMessageIsCompleteWithApprovalResponses,
});

protected _answer(id: string, approved: boolean) {
  void this._chat.addToolApprovalResponse({ id, approved });
}
`;
}
