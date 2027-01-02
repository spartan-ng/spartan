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
import { ReasoningDuration } from './reasoning--duration.preview';
import { defaultImports, defaultSkeleton, ReasoningPreview } from './reasoning.preview';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Reasoning' },
	meta: metaWith('spartan/ui - Reasoning', "Displays the agent's thinking as it streams."),
	title: 'spartan/ui - Reasoning',
};

@Component({
	selector: 'spartan-reasoning',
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
		ReasoningPreview,
		ReasoningDuration,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section spartanMainSection>
			<spartan-section-intro name="Reasoning" lead="Displays the agent's thinking as it streams." showThemeToggle />

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab align="start">
					<spartan-reasoning-preview />
				</div>
				<spartan-code secondTab [code]="_defaultCode()" />
			</spartan-tabs>

			<p class="${hlmP}">
				Reasoning is a line for the agent's thinking. It reads "Thinking" and opens while the model thinks, then reads
				"Thought" and closes when it is done. The thinking sits inside, and the line can show how long it took.
			</p>
			<p class="${hlmP}">
				It is built with
				<a class="${link}" routerLink="/components/trace">Trace</a>
				and a
				<code class="${hlmCode}">hlm-trace-collapsible</code>
				for the thinking.
			</p>

			<spartan-section-sub-heading id="installation">Installation</spartan-section-sub-heading>
			<spartan-cli-tabs
				class="mt-4"
				nxCode="npx nx g @spartan-ng/cli:ui trace"
				ngCode="ng g @spartan-ng/cli:ui trace"
			/>

			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<div class="space-y-4">
				<spartan-code [code]="_imports" />
				<spartan-code [code]="_skeleton" />
			</div>

			<spartan-section-sub-heading id="duration">Duration</spartan-section-sub-heading>
			<p class="${hlmP}">
				Chat clients do not time reasoning. Measure it on the server, send it as message metadata, and show it in a
				<code class="${hlmCode}">hlm-trace-description</code>
				after the title.
			</p>
			<spartan-tabs class="mt-4" firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab align="start">
					<spartan-reasoning-duration />
				</div>
				<spartan-code secondTab [code]="_durationCode()" />
			</spartan-tabs>

			<spartan-section-sub-heading id="ai-sdk">AI SDK</spartan-section-sub-heading>
			<p class="${hlmP}">
				With
				<a class="${link}" href="https://ai-sdk.dev" target="_blank" rel="noreferrer">AI SDK</a>
				and its
				<code class="${hlmCode}">&#64;ai-sdk/angular</code>
				package, render each
				<code class="${hlmCode}">reasoning</code>
				part as a line. Show a plain line until text arrives, so there is nothing to open before the model has written
				anything. Some models send several reasoning parts in one message, and each is a line in the same trace.
			</p>
			<spartan-code class="mt-4" [code]="_aiSdkCode" />

			<spartan-section-sub-heading id="api-reference">API Reference</spartan-section-sub-heading>
			<p class="${hlmP}">
				See the
				<a class="${link}" routerLink="/components/trace" fragment="hlm-api">Trace API reference</a>
				for every input.
			</p>

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="/ai-elements/suggestion" label="Suggestion" />
				<spartan-page-bottom-nav-link direction="previous" href="/ai-elements/prompt-input" label="Prompt Input" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class ReasoningPage {
	constructor() {
		injectComponentDocs();
	}

	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('ai-elements-reasoning');
	protected readonly _defaultCode = computed(() => this._snippets()['default']);
	protected readonly _durationCode = computed(() => this._snippets()['duration']);
	protected readonly _imports = defaultImports;
	protected readonly _skeleton = defaultSkeleton;
	protected readonly _aiSdkCode = `
import { Chat } from '@ai-sdk/angular';

protected readonly _chat = new Chat({});

// Open state per line. Once the person opens or closes a line, their choice wins.
protected readonly _open = signal<Record<string, boolean | undefined>>({});

protected _toggle(key: string, open: boolean) {
  this._open.update((state) => ({ ...state, [key]: open }));
}

// template
@for (message of _chat.messages; track message.id) {
  <hlm-trace>
    @for (part of message.parts; track $index) {
      @if (part.type === 'reasoning') {
        @let key = message.id + '-' + $index;
        @let running = part.state === 'streaming';

        @if (part.text) {
          <hlm-trace-collapsible [expanded]="_open()[key] ?? running" (expandedChange)="_toggle(key, $event)">
            <button hlmTraceCollapsibleTrigger>
              <hlm-trace-line [status]="running ? 'running' : undefined">
                <hlm-trace-title>{{ running ? 'Thinking' : 'Thought' }}</hlm-trace-title>
              </hlm-trace-line>
            </button>
            <hlm-trace-collapsible-content>
              <div class="whitespace-pre-wrap" [textContent]="part.text"></div>
            </hlm-trace-collapsible-content>
          </hlm-trace-collapsible>
        } @else {
          <hlm-trace-line [status]="running ? 'running' : undefined">
            <hlm-trace-title>{{ running ? 'Thinking' : 'Thought' }}</hlm-trace-title>
          </hlm-trace-line>
        }
      }
    }
  </hlm-trace>
}
`;
}
