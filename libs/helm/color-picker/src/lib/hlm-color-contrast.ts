import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTriangleAlert } from '@ng-icons/lucide';
import { BrnColorContrast } from '@spartan-ng/brain/color-picker';
import { classes } from '@spartan-ng/helm/utils';

/**
 * The warning, its content, that the color is hard to read with the other one of its pair. Its place
 * is kept while there is nothing to warn about, so nothing below it moves.
 */
@Component({
	selector: 'hlm-color-contrast',
	exportAs: 'hlmColorContrast',
	imports: [NgIcon],
	providers: [provideIcons({ lucideTriangleAlert })],
	changeDetection: ChangeDetectionStrategy.OnPush,
	hostDirectives: [{ directive: BrnColorContrast, inputs: ['brnColorContrast: against', 'minimum'] }],
	template: `
		<!-- Always visible, as a screen reader follows a live region only while it is there. -->
		<div role="status" class="visible">
			<div class="flex gap-1.5" [class.invisible]="!_contrast.isInsufficient()">
				<ng-icon name="lucideTriangleAlert" class="shrink-0 text-[length:--spacing(4)]" />
				<span><ng-content /></span>
			</div>
		</div>
	`,
})
export class HlmColorContrast {
	protected readonly _contrast = inject(BrnColorContrast);

	constructor() {
		classes(() => ['block text-xs', this._contrast.isInsufficient() ? 'visible' : 'invisible']);
	}
}
