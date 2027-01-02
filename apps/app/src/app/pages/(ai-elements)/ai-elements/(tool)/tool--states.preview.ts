import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTerminal } from '@ng-icons/lucide';
import { HlmCodeBlockImports } from '@spartan-ng/helm/code-block';
import { HlmTraceImports } from '@spartan-ng/helm/trace';

@Component({
	selector: 'spartan-tool-states',
	imports: [HlmTraceImports, HlmCodeBlockImports, NgIcon],
	providers: [provideIcons({ lucideTerminal })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-trace class="max-w-sm">
			<hlm-trace-collapsible>
				<button hlmTraceCollapsibleTrigger>
					<hlm-trace-line>
						<hlm-trace-icon>
							<ng-icon name="lucideTerminal" />
						</hlm-trace-icon>
						<hlm-trace-title>Ran git status --short</hlm-trace-title>
					</hlm-trace-line>
				</button>
				<hlm-trace-collapsible-content>
					<hlm-code-block size="sm">
						<pre hlmCodeBlockContent wrap class="max-h-64" [code]="_status"></pre>
					</hlm-code-block>
				</hlm-trace-collapsible-content>
			</hlm-trace-collapsible>
			<hlm-trace-collapsible>
				<button hlmTraceCollapsibleTrigger>
					<hlm-trace-line status="error">
						<hlm-trace-icon>
							<ng-icon name="lucideTerminal" />
						</hlm-trace-icon>
						<hlm-trace-title>Failed to run pnpm dev</hlm-trace-title>
					</hlm-trace-line>
				</button>
				<hlm-trace-collapsible-content>
					<hlm-code-block size="sm">
						<pre hlmCodeBlockContent wrap class="max-h-64" [code]="_timeout"></pre>
					</hlm-code-block>
				</hlm-trace-collapsible-content>
			</hlm-trace-collapsible>
			<hlm-trace-line>
				<hlm-trace-icon>
					<ng-icon name="lucideTerminal" />
				</hlm-trace-icon>
				<hlm-trace-title>Denied rm -rf dist</hlm-trace-title>
			</hlm-trace-line>
			<hlm-trace-line status="running">
				<hlm-trace-icon>
					<ng-icon name="lucideTerminal" />
				</hlm-trace-icon>
				<hlm-trace-title>Running pnpm test</hlm-trace-title>
			</hlm-trace-line>
		</hlm-trace>
	`,
})
export class ToolStates {
	protected readonly _status = ` M src/app/api/chat/route.ts
 M src/app/chat/chat.ts`;
	protected readonly _timeout = 'Command timed out after 120 seconds.';
}
