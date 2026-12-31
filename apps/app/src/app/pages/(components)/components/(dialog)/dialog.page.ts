import type { RouteMeta } from '@analogjs/router';
import { Component, computed, inject } from '@angular/core';
import { NgIcon, provideIcons } from '@ng-icons/core';
import { lucideTriangleAlert } from '@ng-icons/lucide';
import { injectComponentDocs } from '@spartan-ng/app/app/core/services/component-docs';
import { PrimitiveSnippetsService } from '@spartan-ng/app/app/core/services/primitive-snippets.service';
import { CodeRtlPreview } from '@spartan-ng/app/app/shared/code/code-rtl-preview';
import { RtlHeader } from '@spartan-ng/app/app/shared/code/rtl-header';
import { InstallTabs } from '@spartan-ng/app/app/shared/layout/install-tabs';
import { SectionSubSubHeading } from '@spartan-ng/app/app/shared/layout/section-sub-sub-heading';
import { HlmAlertImports } from '@spartan-ng/helm/alert';
import { hlmCode, hlmP } from '@spartan-ng/helm/typography';
import { Code } from '../../../../shared/code/code';
import { CodePreview } from '../../../../shared/code/code-preview';
import { MainSection } from '../../../../shared/layout/main-section';
import { PageBottomNav } from '../../../../shared/layout/page-bottom-nav/page-bottom-nav';
import { PageBottomNavLink } from '../../../../shared/layout/page-bottom-nav/page-bottom-nav-link';
import { PageNav } from '../../../../shared/layout/page-nav/page-nav';
import { SectionIntro } from '../../../../shared/layout/section-intro';
import { SectionSubHeading } from '../../../../shared/layout/section-sub-heading';
import { Tabs } from '../../../../shared/layout/tabs';
import { UIApiDocs } from '../../../../shared/layout/ui-docs-section/ui-docs-section';
import { metaWith } from '../../../../shared/meta/meta.util';
import { DialogDismissOptions } from './dialog--dismiss-options.preview';
import { DialogDraggable } from './dialog--draggable.preview';
import { DialogNoCloseButton } from './dialog--no-close-button.preview';
import { DialogRtl } from './dialog--rtl.preview';
import { DialogScrollableContent } from './dialog--scrollable-content.preview';
import { DialogStickyFooter } from './dialog--sticky-footer.preview';
import { DialogClosePreview } from './dialog-close.preview';
import { DialogContextMenuPreview } from './dialog-context-menu.preview';
import { DialogDeclarativePreview } from './dialog-declarative.preview';
import { DialogDynamicPreview } from './dialog-dynamic-component.preview';
import { DialogPreview, defaultImports, defaultSkeleton } from './dialog.preview';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'Dialog', api: 'dialog' },
	meta: metaWith(
		'spartan/ui - Dialog',
		'A window overlaid on either the primary window or another dialog window, rendering the content underneath inert.',
	),
	title: 'spartan/ui - Dialog',
};
@Component({
	selector: 'spartan-dialog',
	imports: [
		UIApiDocs,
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
		NgIcon,
		HlmAlertImports,
		SectionSubSubHeading,
		RtlHeader,
		CodeRtlPreview,
		DialogPreview,
		DialogContextMenuPreview,
		DialogDynamicPreview,
		DialogDeclarativePreview,
		DialogClosePreview,
		DialogDraggable,
		DialogNoCloseButton,
		DialogDismissOptions,
		DialogStickyFooter,
		DialogScrollableContent,
		DialogRtl,
	],
	providers: [provideIcons({ lucideTriangleAlert })],
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Dialog"
				lead="A window overlaid on either the primary window or another dialog window, rendering the content underneath inert."
				showThemeToggle
			/>

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-dialog-preview />
				</div>
				<spartan-code secondTab [code]="_defaultCode()" />
			</spartan-tabs>

			<spartan-install-tabs primitive="dialog" />

			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<div class="mt-6 space-y-4">
				<spartan-code [code]="_defaultImports" />
				<spartan-code [code]="_defaultSkeleton" />
			</div>

			<spartan-section-sub-heading id="examples">Examples</spartan-section-sub-heading>
			<h3 id="no-close-button" spartanH4>No Close Button</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-dialog-no-close-button />
				</div>
				<spartan-code secondTab [code]="_noCloseButtonCode()" />
			</spartan-tabs>

			<h3 id="dismiss-options" spartanH4>Dismiss Options</h3>
			<p class="${hlmP} mb-6">
				Use
				<code class="${hlmCode}">disableClose</code>
				to block every user-initiated dismissal (Escape, backdrop clicks, and outside pointer events), or
				<code class="${hlmCode}">closeOnOutsidePointerEvents</code>
				to only control whether clicks outside the dialog close it. Hover the toggle labels in the example for a summary
				of each option, then open the dialog and try Escape or a backdrop click.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-dialog-dismiss-options />
				</div>
				<spartan-code secondTab [code]="_dismissOptionsCode()" />
			</spartan-tabs>

			<h3 id="sticky-footer" spartanH4>Sticky Footer</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-dialog-sticky-footer />
				</div>
				<spartan-code secondTab [code]="_stickyFooterCode()" />
			</spartan-tabs>

			<h3 id="scrollable-content" spartanH4>Scrollable Content</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-dialog-scrollable-content />
				</div>
				<spartan-code secondTab [code]="_scrollableContentCode()" />
			</spartan-tabs>

			<h3 id="draggable" spartanH4>Draggable</h3>
			<p class="${hlmP} mb-6">
				Add
				<code class="${hlmCode}">hlmDialogDrag</code>
				to the dialog content and
				<code class="${hlmCode}">hlmDialogDragHandle</code>
				to the element it moves by, normally the header. A press moved past a few pixels moves the dialog, a click stays
				a click, and buttons, links and fields inside the handle keep working. The dialog stays inside the window while
				it moves, when the window is resized and when its content grows. A double click on the handle centres it again,
				and every opening starts centred. Use
				<code class="${hlmCode}">hlmDialogDragDisabled</code>
				to turn moving off, and the
				<code class="${hlmCode}">moved</code>
				output to read the offset from the centre. Only a dialog that the overlay places with its global position
				strategy moves: the default, centred dialog, also with
				<code class="${hlmCode}">attachTo</code>
				when
				<code class="${hlmCode}">attachPositions</code>
				is empty. A dialog placed next to its
				<code class="${hlmCode}">attachTo</code>
				element (with
				<code class="${hlmCode}">attachPositions</code>
				) or by a
				<code class="${hlmCode}">positionStrategy</code>
				that is not global stays where the overlay puts it: moving is off for it.
			</p>
			<p class="${hlmP} mb-6">
				For the keyboard, place a button with
				<code class="${hlmCode}">hlmDialogMoveButton</code>
				in the content, with an accessible name and, through
				<code class="${hlmCode}">aria-describedby</code>
				, a description of its keys. Place it after the fields, so the first field still gets the initial focus. It does
				nothing on a click: while it has focus, the arrow keys move the dialog, Shift with an arrow key moves it five
				times as far, Home centres it, and Escape still closes the dialog. While moving is turned off the button stays,
				marked disabled, and only
				<code class="${hlmCode}">reset()</code>
				centres the dialog. To call it from the template, export the directive with
				<code class="${hlmCode}">#drag="brnDialogDrag"</code>
				on the element that carries
				<code class="${hlmCode}">hlmDialogDrag</code>
				.
			</p>
			<p class="${hlmP} mb-6">
				To move a dialog opened through
				<code class="${hlmCode}">HlmDialogService</code>
				, give the opened component
				<code class="${hlmCode}">hostDirectives: [HlmDialogDrag]</code>
				, and put
				<code class="${hlmCode}">hlmDialogDragHandle</code>
				on its header and, for the keyboard, a button with
				<code class="${hlmCode}">hlmDialogMoveButton</code>
				in its template. With the host directive the component reaches
				<code class="${hlmCode}">reset()</code>
				with
				<code class="${hlmCode}">inject(BrnDialogDrag)</code>
				. To set
				<code class="${hlmCode}">hlmDialogDragDisabled</code>
				,
				<code class="${hlmCode}">boundary</code>
				or
				<code class="${hlmCode}">keyboardStep</code>
				, put
				<code class="${hlmCode}">hlmDialogDrag</code>
				with its inputs on an element of the component's template that holds the handle and the move button, instead of
				the host directive; the component then reaches
				<code class="${hlmCode}">reset()</code>
				with
				<code class="${hlmCode}">viewChild(BrnDialogDrag)</code>
				or with
				<code class="${hlmCode}">#drag="brnDialogDrag"</code>
				in its template. Use either the host directive or
				<code class="${hlmCode}">hlmDialogDrag</code>
				on an element of the template, not both on one dialog.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-dialog-draggable />
				</div>
				<spartan-code secondTab [code]="_draggableCode()" />
			</spartan-tabs>

			<h3 id="declarative-usage" spartanH4>Declarative Usage</h3>
			<p class="${hlmP} mb-6">
				Spartan's dialog supports declarative usage. Simply set it's state
				<code class="${hlmCode}">input</code>
				to
				<code class="${hlmCode}">open</code>
				or
				<code class="${hlmCode}">closed</code>
				and let spartan handle the rest. This allows you to leverage the power of declarative code, like listening to
				changes in an input field, debouncing the value, and opening the dialog only if the user's enters the correct
				passphrase.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-dialog-declarative-preview />
				</div>
				<spartan-code secondTab [code]="_declarativeCode()" />
			</spartan-tabs>

			<h3 id="inside-menu" spartanH4>Inside Menu</h3>
			<p class="${hlmP} mb-6">
				Use the
				<code class="${hlmCode}">hlmDialogTriggerFor</code>
				on the menu button, which takes in a reference to the hlm-dialog, to open the dialog from within a menu.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-dialog-context-menu />
				</div>
				<spartan-code secondTab [code]="_contextMenuCode()" />
			</spartan-tabs>

			<h3 id="dynamic-component" spartanH4>Dynamic Component</h3>
			<p class="${hlmP} mb-6">
				You can dynamically open a dialog with a component rendered as the content. The dialog context can be injected
				into the dynamic component using the provided
				<code class="${hlmCode}">injectBrnDialogContext</code>
				function.
			</p>
			<div hlmAlert class="mb-6" variant="destructive">
				<ng-icon name="lucideTriangleAlert" />
				<p hlmAlertTitle>Note</p>
				<div hlmAlertDescription class="leading-loose">
					<p>
						Avoid using the
						<code class="${hlmCode}">&lt;hlm-dialog-content&gt;</code>
						tag when your dialog relies on dynamic content. Using it in this case can cause the dialog to repeatedly
						render itself in a loop. The tag is meant to wrap static content for the dialog, but with a dynamic
						component, the component automatically acts as the wrapper.
					</p>
				</div>
			</div>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-dialog-dynamic-component-preview />
				</div>
				<spartan-code secondTab [code]="_dynamicComponentCode()" />
			</spartan-tabs>

			<h3 id="close-dialog" spartanH4>Close Dialog</h3>
			<p class="${hlmP} mb-6">
				You can close the dialog by using a directive, a template reference, or a viewchild/contentchild reference to
				the dialog.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-dialog-close-preview />
				</div>
				<spartan-code secondTab [code]="_closeCode()" />
			</spartan-tabs>

			<spartan-header-rtl />
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanRtlCodePreview firstTab>
					<spartan-dialog-rtl />
				</div>
				<spartan-code secondTab [code]="_rtlCode()" />
			</spartan-tabs>

			<spartan-section-sub-heading id="brn-api">Brain API</spartan-section-sub-heading>
			<spartan-ui-api-docs docType="brain" />

			<spartan-section-sub-heading id="hlm-api">Helm API</spartan-section-sub-heading>
			<spartan-ui-api-docs docType="helm" />

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="dropdown-menu" label="Dropdown Menu" />
				<spartan-page-bottom-nav-link direction="previous" href="date-picker" label="Date Picker" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class DialogPage {
	constructor() {
		injectComponentDocs();
	}

	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('dialog');
	protected readonly _defaultCode = computed(() => this._snippets()['default']);
	protected readonly _noCloseButtonCode = computed(() => this._snippets()['noCloseButton']);
	protected readonly _dismissOptionsCode = computed(() => this._snippets()['dismissOptions']);
	protected readonly _stickyFooterCode = computed(() => this._snippets()['stickyFooter']);
	protected readonly _scrollableContentCode = computed(() => this._snippets()['scrollableContent']);
	protected readonly _draggableCode = computed(() => this._snippets()['draggable']);
	protected readonly _contextMenuCode = computed(() => this._snippets()['contextMenu']);
	protected readonly _dynamicComponentCode = computed(() => this._snippets()['dynamicComponent']);
	protected readonly _declarativeCode = computed(() => this._snippets()['declarative']);
	protected readonly _closeCode = computed(() => this._snippets()['close']);
	protected readonly _rtlCode = computed(() => this._snippets()['rtl']);
	protected readonly _defaultSkeleton = defaultSkeleton;
	protected readonly _defaultImports = defaultImports;
}
