import type { RouteMeta } from '@analogjs/router';
import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { MainSection } from '@spartan-ng/app/app/shared/layout/main-section';
import { metaWith } from '@spartan-ng/app/app/shared/meta/meta.util';
import { link } from '@spartan-ng/app/app/shared/typography/link';
import { hlmMuted } from '@spartan-ng/helm/typography';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Not Found' },
	meta: metaWith('spartan/ui - Page not found', 'Seems like you got lost browsing spartan/ui.'),
	title: 'spartan/ui - Page not found',
};

@Component({
	selector: 'spartan-ai-elements-not-found',
	imports: [MainSection, RouterLink],
	template: `
		<section spartanMainSection class="flex flex-col items-center justify-center">
			<div class="-mt-[25%] mb-8 flex items-center">
				<p class="${hlmMuted}">
					This page could not be found.
					<a class="${link}" routerLink="/ai-elements">Back to AI Elements</a>
				</p>
			</div>
		</section>
	`,
})
export default class AiElementsNotFoundPage {}
