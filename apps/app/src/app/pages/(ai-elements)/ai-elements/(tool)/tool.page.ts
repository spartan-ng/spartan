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
import { HlmTableImports } from '@spartan-ng/helm/table';
import { hlmCode, hlmP } from '@spartan-ng/helm/typography';
import { ToolApproval } from './tool--approval.preview';
import { ToolSheet } from './tool--sheet.preview';
import { ToolStates } from './tool--states.preview';
import { defaultImports, defaultSkeleton, ToolPreview } from './tool.preview';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Tool' },
	meta: metaWith('spartan/ui - Tool', 'Displays a tool call the agent makes, from input to output.'),
	title: 'spartan/ui - Tool',
};

@Component({
	selector: 'spartan-tool',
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
		HlmTableImports,
		ToolPreview,
		ToolStates,
		ToolSheet,
		ToolApproval,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Tool"
				lead="Displays a tool call the agent makes, from input to output."
				showThemeToggle
			/>

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab align="start">
					<spartan-tool-preview />
				</div>
				<spartan-code secondTab [code]="_defaultCode()" />
			</spartan-tabs>

			<p class="${hlmP}">
				Tool is a tool call the agent makes, such as running a command or reading a file. The line follows the call from
				input to output, including errors and calls that wait for approval.
			</p>
			<p class="${hlmP}">
				It is built with
				<a class="${link}" routerLink="/components/trace">Trace</a>
				and uses a
				<code class="${hlmCode}">hlm-trace-collapsible</code>
				for each call that has output.
			</p>

			<spartan-section-sub-heading id="installation">Installation</spartan-section-sub-heading>
			<spartan-cli-tabs class="mt-4" [nxCode]="_nxInstall" [ngCode]="_ngInstall" />

			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<div class="space-y-4">
				<spartan-code [code]="_imports" />
				<spartan-code [code]="_skeleton" />
			</div>

			<spartan-section-sub-heading id="states">States</spartan-section-sub-heading>
			<p class="${hlmP}">
				Trace does not read tool parts. Map each part's
				<code class="${hlmCode}">state</code>
				to a
				<code class="${hlmCode}">status</code>
				and a title.
			</p>
			<spartan-tabs class="mt-4" firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab align="start">
					<spartan-tool-states />
				</div>
				<spartan-code secondTab [code]="_statesCode()" />
			</spartan-tabs>

			<div hlmTableContainer class="mt-6">
				<table hlmTable>
					<thead hlmTHead>
						<tr hlmTr>
							<th hlmTh>Tool part state</th>
							<th hlmTh>Status</th>
							<th hlmTh>Title</th>
						</tr>
					</thead>
					<tbody hlmTBody>
						@for (row of _states; track row.state) {
							<tr hlmTr>
								<td hlmTd class="font-mono text-xs whitespace-normal">{{ row.state }}</td>
								<td hlmTd class="whitespace-normal">{{ row.status }}</td>
								<td hlmTd class="whitespace-normal">{{ row.title }}</td>
							</tr>
						}
					</tbody>
				</table>
			</div>

			<p class="${hlmP}">
				A tool is a plain
				<code class="${hlmCode}">hlm-trace-line</code>
				while it runs, and a
				<code class="${hlmCode}">hlm-trace-collapsible</code>
				once its output arrives. A tool that runs on the client stays
				<code class="${hlmCode}">input-available</code>
				after the chat stops until you add its output. Treat it as waiting, not failed.
			</p>

			<spartan-code class="mt-4" [code]="_toolLineCode" />

			<spartan-section-sub-heading id="output-in-a-sheet">Output in a Sheet</spartan-section-sub-heading>
			<p class="${hlmP}">
				For long output, make the
				<code class="${hlmCode}">hlm-trace-line</code>
				a sheet trigger and show the output in the
				<a class="${link}" routerLink="/components/sheet">Sheet</a>
				component. The same idea appears in the
				<a class="${link}" routerLink="/components/trace" fragment="dialog">Trace dialog</a>
				example.
			</p>
			<spartan-tabs class="mt-4" firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab align="start">
					<spartan-tool-sheet />
				</div>
				<spartan-code secondTab [code]="_sheetCode()" />
			</spartan-tabs>

			<spartan-section-sub-heading id="approval">Approval</spartan-section-sub-heading>
			<p class="${hlmP}">
				A pending approval is a question for the person, not a step the agent took, so it sits outside the trace as an
				item. Once the person answers, the tool goes back to being a line. See
				<a class="${link}" routerLink="/ai-elements/confirmation">Confirmation</a>
				for the same flow.
			</p>
			<spartan-tabs class="mt-4" firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab align="start">
					<spartan-tool-approval />
				</div>
				<spartan-code secondTab [code]="_approvalCode()" />
			</spartan-tabs>

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link direction="previous" href="/ai-elements/suggestion" label="Suggestion" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class ToolPage {
	constructor() {
		injectComponentDocs();
	}

	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('ai-elements-tool');
	protected readonly _defaultCode = computed(() => this._snippets()['default']);
	protected readonly _statesCode = computed(() => this._snippets()['states']);
	protected readonly _sheetCode = computed(() => this._snippets()['sheet']);
	protected readonly _approvalCode = computed(() => this._snippets()['approval']);
	protected readonly _imports = defaultImports;
	protected readonly _skeleton = defaultSkeleton;
	protected readonly _nxInstall = `npx nx g @spartan-ng/cli:ui trace
npx nx g @spartan-ng/cli:ui code-block`;
	protected readonly _ngInstall = `ng g @spartan-ng/cli:ui trace
ng g @spartan-ng/cli:ui code-block`;

	protected readonly _toolLineCode = `
@if (tool.state === 'output-denied' || (tool.state === 'approval-responded' && !tool.approval.approved)) {
  <hlm-trace-line>
    <hlm-trace-icon><ng-icon name="lucideTerminal" /></hlm-trace-icon>
    <hlm-trace-title>Denied {{ tool.input.command }}</hlm-trace-title>
  </hlm-trace-line>
} @else if (tool.state === 'output-available' || tool.state === 'output-error') {
  @let failed = tool.state === 'output-error';

  <hlm-trace-collapsible>
    <button hlmTraceCollapsibleTrigger>
      <hlm-trace-line [status]="failed ? 'error' : undefined">
        <hlm-trace-icon><ng-icon name="lucideTerminal" /></hlm-trace-icon>
        <hlm-trace-title>{{ failed ? 'Failed to run' : 'Ran' }} {{ tool.input.command }}</hlm-trace-title>
      </hlm-trace-line>
    </button>
    <hlm-trace-collapsible-content>
      <hlm-code-block size="sm">
        <pre hlmCodeBlockContent wrap class="max-h-64" [code]="failed ? tool.errorText : tool.output.stdout"></pre>
      </hlm-code-block>
    </hlm-trace-collapsible-content>
  </hlm-trace-collapsible>
} @else {
  <hlm-trace-line [status]="streaming ? 'running' : 'error'">
    <hlm-trace-icon><ng-icon name="lucideTerminal" /></hlm-trace-icon>
    <hlm-trace-title>{{ streaming ? 'Running' : 'Failed to run' }} {{ tool.input.command }}</hlm-trace-title>
  </hlm-trace-line>
}
`;

	protected readonly _states = [
		{
			state: 'input-streaming, input-available',
			status: 'running while the chat streams',
			title: 'Running …',
		},
		{
			state: 'input-streaming, input-available after the chat stops',
			status: 'error',
			title: 'Failed to run …',
		},
		{
			state: 'approval-requested',
			status: '-',
			title: 'Not a line. An item outside the trace with Approve and Deny buttons.',
		},
		{
			state: 'approval-responded',
			status: 'running if approved, none if not',
			title: 'Running … if approved, Denied … if not',
		},
		{ state: 'output-available', status: 'none', title: 'Ran …' },
		{ state: 'output-error', status: 'error', title: 'Failed to run …' },
		{ state: 'output-denied', status: 'none', title: 'Denied …' },
	];
}
