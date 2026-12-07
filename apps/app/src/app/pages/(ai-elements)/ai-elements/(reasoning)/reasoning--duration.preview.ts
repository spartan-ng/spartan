import { ChangeDetectionStrategy, Component } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideCircleCheck } from '@ng-icons/lucide';
import { HlmTraceImports } from '@spartan-ng/helm/trace';

@Component({
	selector: 'spartan-reasoning-duration',
	imports: [HlmTraceImports, NgIcon],
	providers: [provideIcons({ lucideCircleCheck })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-trace class="max-w-sm">
			<hlm-trace-collapsible>
				<button hlmTraceCollapsibleTrigger>
					<hlm-trace-line>
						<hlm-trace-icon>
							<ng-icon name="lucideCircleCheck" />
						</hlm-trace-icon>
						<hlm-trace-title>Thought</hlm-trace-title>
						<hlm-trace-description>12s</hlm-trace-description>
					</hlm-trace-line>
				</button>
				<hlm-trace-collapsible-content>
					The build log shows install and compile finish in under a minute. Image optimization takes almost four, and it
					reruns on every deploy because the cache key includes the commit hash.
				</hlm-trace-collapsible-content>
			</hlm-trace-collapsible>
		</hlm-trace>
	`,
})
export class ReasoningDuration {}
