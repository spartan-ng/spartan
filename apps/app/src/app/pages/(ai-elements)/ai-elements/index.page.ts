import type { RouteMeta } from '@analogjs/router';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { aiElements } from '@spartan-ng/app/app/shared/components/navigation-items';
import { MainSection } from '@spartan-ng/app/app/shared/layout/main-section';
import { PageBottomNav } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav';
import { PageBottomNavLink } from '@spartan-ng/app/app/shared/layout/page-bottom-nav/page-bottom-nav-link';
import { PageNav } from '@spartan-ng/app/app/shared/layout/page-nav/page-nav';
import { SectionIntro } from '@spartan-ng/app/app/shared/layout/section-intro';
import { SectionSubHeading } from '@spartan-ng/app/app/shared/layout/section-sub-heading';
import { metaWith } from '@spartan-ng/app/app/shared/meta/meta.util';
import { link } from '@spartan-ng/app/app/shared/typography/link';
import { hlmP } from '@spartan-ng/helm/typography';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'AI Elements' },
	meta: metaWith('spartan/ui - AI Elements', 'Patterns for agentic interfaces, built from spartan/ui components.'),
	title: 'spartan/ui - AI Elements',
};

@Component({
	selector: 'spartan-ai-elements-index',
	imports: [MainSection, SectionIntro, SectionSubHeading, PageBottomNav, PageBottomNavLink, PageNav, RouterLink],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="AI Elements"
				lead="Patterns for agentic interfaces, built from spartan/ui components."
			/>

			<p class="${hlmP}">
				Each AI Element is a composition of spartan/ui components that you copy into your project. There is nothing
				extra to install beyond the components a pattern uses, and the code is yours to change.
			</p>
			<p class="${hlmP}">
				The steps an agent takes inside a reply are built on
				<a class="${link}" routerLink="/components/trace">Trace</a>
				so that every step has the same shape.
			</p>

			<spartan-section-sub-heading id="patterns">Patterns</spartan-section-sub-heading>
			<div class="mt-6 grid gap-6 md:grid-cols-2">
				@for (element of _elements; track element.url) {
					<a class="group flex flex-col gap-1" [routerLink]="'/ai-elements' + element.url">
						<span class="font-medium underline-offset-4 group-hover:underline">{{ element.label }}</span>
						<span class="text-muted-foreground text-sm">{{ element.description }}</span>
					</a>
				}
			</div>

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="/ai-elements/confirmation" label="Confirmation" />
				<spartan-page-bottom-nav-link direction="previous" href="/components" label="Components" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class AiElementsIndexPage {
	protected readonly _elements = aiElements;
}
