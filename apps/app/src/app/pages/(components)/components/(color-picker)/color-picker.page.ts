import type { RouteMeta } from '@analogjs/router';
import { Component, computed, inject } from '@angular/core';
import { injectComponentDocs } from '../../../../core/services/component-docs';
import { PrimitiveSnippetsService } from '../../../../core/services/primitive-snippets.service';
import { Code } from '../../../../shared/code/code';
import { CodePreview } from '../../../../shared/code/code-preview';
import { CodeRtlPreview } from '../../../../shared/code/code-rtl-preview';
import { RtlHeader } from '../../../../shared/code/rtl-header';
import { InstallTabs } from '../../../../shared/layout/install-tabs';
import { MainSection } from '../../../../shared/layout/main-section';
import { PageBottomNav } from '../../../../shared/layout/page-bottom-nav/page-bottom-nav';
import { PageBottomNavLink } from '../../../../shared/layout/page-bottom-nav/page-bottom-nav-link';
import { PageNav } from '../../../../shared/layout/page-nav/page-nav';
import { SectionIntro } from '../../../../shared/layout/section-intro';
import { SectionSubHeading } from '../../../../shared/layout/section-sub-heading';
import { Tabs } from '../../../../shared/layout/tabs';
import { UIApiDocs } from '../../../../shared/layout/ui-docs-section/ui-docs-section';
import { metaWith } from '../../../../shared/meta/meta.util';
import { ColorPickerContrast } from './color-picker--contrast.example';
import { ColorPickerDisabled } from './color-picker--disabled.example';
import { ColorPickerForm } from './color-picker--form.example';
import { ColorPickerInline } from './color-picker--inline.example';
import { ColorPickerRtlPreview } from './color-picker--rtl.example';
import { ColorPickerSwatches } from './color-picker--swatches.example';

import { hlmCode } from '@spartan-ng/helm/typography';
import { SectionSubSubHeading } from '../../../../shared/layout/section-sub-sub-heading';
import { ColorPickerPreview, defaultImports, defaultSkeleton } from './color-picker.preview';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Color Picker', api: 'color-picker' },
	meta: metaWith(
		'spartan/ui - Color Picker',
		'Picks a color from swatches, a two-dimensional area, a hue slider or a code.',
	),
	title: 'spartan/ui - Color Picker',
};
@Component({
	selector: 'spartan-color-picker',
	imports: [
		MainSection,
		InstallTabs,
		Code,
		SectionIntro,
		SectionSubHeading,
		Tabs,
		CodePreview,
		PageNav,
		PageBottomNav,
		PageBottomNavLink,
		SectionSubSubHeading,
		UIApiDocs,
		RtlHeader,
		CodeRtlPreview,
		ColorPickerContrast,
		ColorPickerDisabled,
		ColorPickerForm,
		ColorPickerInline,
		ColorPickerPreview,
		ColorPickerRtlPreview,
		ColorPickerSwatches,
	],
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Color Picker"
				lead="Picks a color from swatches, a two-dimensional area, a hue slider or a code."
				showThemeToggle
			/>

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-color-picker-preview />
				</div>
				<spartan-code secondTab [code]="_defaultCode()" />
			</spartan-tabs>

			<spartan-install-tabs primitive="color-picker" />

			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<div class="mt-6 space-y-4">
				<spartan-code [code]="_defaultImports" />
				<spartan-code [code]="_defaultSkeleton" />
			</div>
			<p class="pt-4">
				The value is a
				<code class="${hlmCode}">#rrggbb</code>
				code, or
				<code class="${hlmCode}">null</code>
				for no color.
				<code class="${hlmCode}">valueChange</code>
				emits while a handle is dragged,
				<code class="${hlmCode}">valueCommit</code>
				once the drag ends. Escape takes the color back that was there when the popover opened.
			</p>

			<spartan-section-sub-heading id="examples">Examples</spartan-section-sub-heading>

			<h3 id="examples__swatches" spartanH4>Swatches only</h3>
			<p class="py-2">
				Leave out the parts you do not need. With
				<code class="${hlmCode}">autoCloseOnSelect</code>
				a click on a swatch closes the popover. A swatch of the value
				<code class="${hlmCode}">null</code>
				is the choice of no color.
			</p>
			<p class="py-2">
				For several things with colors of their own, e.g. a selected text, set
				<code class="${hlmCode}">mixed</code>
				on the swatches: none is checked until one is taken. Write the color at
				<code class="${hlmCode}">picked</code>
				. An arrow key moves the choice and does not emit it; Enter or Space on the swatch does.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-color-picker-swatches />
				</div>
				<spartan-code secondTab [code]="_swatchesCode()" />
			</spartan-tabs>

			<h3 id="examples__contrast" spartanH4>Contrast</h3>
			<p class="py-2">
				Use
				<code class="${hlmCode}">hlm-color-contrast</code>
				to warn about a color that is hard to read with the other one of its pair.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-color-picker-contrast />
				</div>
				<spartan-code secondTab [code]="_contrastCode()" />
			</spartan-tabs>

			<h3 id="examples__inline" spartanH4>Inline</h3>
			<p class="py-2">
				Use
				<code class="${hlmCode}">brnColorPicker</code>
				to have the parts without a popover.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-color-picker-inline />
				</div>
				<spartan-code secondTab [code]="_inlineCode()" />
			</spartan-tabs>

			<h3 id="examples__disabled" spartanH4>Disabled</h3>
			<p class="py-2">
				Use the
				<code class="${hlmCode}">disabled</code>
				input to disable the color picker.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-color-picker-disabled />
				</div>
				<spartan-code secondTab [code]="_disabledCode()" />
			</spartan-tabs>

			<h3 id="examples__form" spartanH4>Form</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-color-picker-form />
				</div>
				<spartan-code secondTab [code]="_formCode()" />
			</spartan-tabs>

			<spartan-header-rtl />
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanRtlCodePreview firstTab>
					<spartan-color-picker-rtl-preview />
				</div>
				<spartan-code secondTab [code]="_rtlCode()" />
			</spartan-tabs>

			<spartan-section-sub-heading id="brn-api">Brain API</spartan-section-sub-heading>
			<spartan-ui-api-docs docType="brain" />

			<spartan-section-sub-heading id="hlm-api">Helm API</spartan-section-sub-heading>
			<spartan-ui-api-docs docType="helm" />

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="combobox" label="Combobox" />
				<spartan-page-bottom-nav-link direction="previous" href="collapsible" label="Collapsible" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class ColorPickerPage {
	constructor() {
		injectComponentDocs();
	}

	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('color-picker');
	protected readonly _defaultCode = computed(() => this._snippets()['default']);
	protected readonly _rtlCode = computed(() => this._snippets()['rtl']);

	protected readonly _swatchesCode = computed(() => this._snippets()['swatches']);
	protected readonly _contrastCode = computed(() => this._snippets()['contrast']);
	protected readonly _inlineCode = computed(() => this._snippets()['inline']);
	protected readonly _disabledCode = computed(() => this._snippets()['disabled']);
	protected readonly _formCode = computed(() => this._snippets()['form']);

	protected readonly _defaultImports = defaultImports;
	protected readonly _defaultSkeleton = defaultSkeleton;
}
