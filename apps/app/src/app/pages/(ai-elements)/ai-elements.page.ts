import type { RouteMeta } from '@analogjs/router';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { Page } from '../../shared/layout/page';
import { metaWith } from '../../shared/meta/meta.util';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'AI Elements' },
	meta: metaWith('spartan/ui - AI Elements', 'Patterns for agentic interfaces, built from spartan/ui components.'),
	title: 'spartan/ui - AI Elements',
};

@Component({
	selector: 'spartan-ai-elements',
	imports: [Page],
	changeDetection: ChangeDetectionStrategy.OnPush,
	host: {
		class: '[--stable-height:78.75px]',
	},
	template: `
		<spartan-page />
	`,
})
export default class AiElementsPage {}
