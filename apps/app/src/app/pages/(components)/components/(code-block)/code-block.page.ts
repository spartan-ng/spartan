import type { RouteMeta } from '@analogjs/router';
import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { injectComponentDocs } from '@spartan-ng/app/app/core/services/component-docs';
import { PrimitiveSnippetsService } from '@spartan-ng/app/app/core/services/primitive-snippets.service';
import { CodeRtlPreview } from '@spartan-ng/app/app/shared/code/code-rtl-preview';
import { RtlHeader } from '@spartan-ng/app/app/shared/code/rtl-header';
import { SectionSubSubHeading } from '@spartan-ng/app/app/shared/layout/section-sub-sub-heading';
import { UIApiDocs } from '@spartan-ng/app/app/shared/layout/ui-docs-section/ui-docs-section';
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
import { TabsCli } from '../../../../shared/layout/tabs-cli';
import { metaWith } from '../../../../shared/meta/meta.util';
import { CodeBlockActions } from './code-block--actions.preview';
import { CodeBlockAnsi } from './code-block--ansi.preview';
import { CodeBlockBasic } from './code-block--basic.preview';
import { CodeBlockDestructive } from './code-block--destructive.preview';
import { CodeBlockDiff } from './code-block--diff.preview';
import { CodeBlockFloatingActions } from './code-block--floating-actions.preview';
import { CodeBlockHeader } from './code-block--header.preview';
import { CodeBlockHeight } from './code-block--height.preview';
import { CodeBlockHighlightedLines } from './code-block--highlighted-lines.preview';
import { CodeBlockLanguages } from './code-block--languages.preview';
import { CodeBlockLineNumbers } from './code-block--line-numbers.preview';
import { CodeBlockMessage } from './code-block--message.preview';
import { CodeBlockRtlPreview } from './code-block--rtl.example';
import { CodeBlockShowMore } from './code-block--show-more.preview';
import { CodeBlockSize } from './code-block--size.preview';
import { CodeBlockStartLine } from './code-block--start-line.preview';
import { CodeBlockStreaming } from './code-block--streaming.preview';
import { CodeBlockSyntaxHighlighting } from './code-block--syntax-highlighting.preview';
import { CodeBlockTabs } from './code-block--tabs.preview';
import { CodeBlockTrace } from './code-block--trace.preview';
import { CodeBlockTypeset } from './code-block--typeset.preview';
import { CodeBlockWrap } from './code-block--wrap.preview';
import { CodeBlockPreview, defaultImports, defaultSkeleton } from './code-block.preview';

export const routeMeta: RouteMeta = {
	data: { breadcrumb: 'code-block', api: 'code-block' },
	meta: metaWith(
		'spartan/ui - Code Block',
		'Displays code, terminal output and diffs with an optional header, line numbers and a copy button.',
	),
	title: 'spartan/ui - Code Block',
};

@Component({
	selector: 'spartan-code-block',
	imports: [
		MainSection,
		Code,
		SectionIntro,
		SectionSubHeading,
		Tabs,
		TabsCli,
		CodeBlockPreview,
		CodePreview,
		PageNav,
		PageBottomNav,
		PageBottomNavLink,
		SectionSubSubHeading,
		UIApiDocs,
		RtlHeader,
		CodeRtlPreview,
		CodeBlockBasic,
		CodeBlockHeader,
		CodeBlockActions,
		CodeBlockFloatingActions,
		CodeBlockLineNumbers,
		CodeBlockStartLine,
		CodeBlockWrap,
		CodeBlockHighlightedLines,
		CodeBlockDiff,
		CodeBlockHeight,
		CodeBlockShowMore,
		CodeBlockSize,
		CodeBlockDestructive,
		CodeBlockTrace,
		CodeBlockTabs,
		CodeBlockMessage,
		CodeBlockTypeset,
		CodeBlockSyntaxHighlighting,
		CodeBlockLanguages,
		CodeBlockAnsi,
		CodeBlockStreaming,
		CodeBlockRtlPreview,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<section spartanMainSection>
			<spartan-section-intro
				name="Code Block"
				lead="Displays code, terminal output and diffs with an optional header, line numbers and a copy button."
				showThemeToggle
			/>

			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-preview />
				</div>
				<spartan-code secondTab [code]="_defaultCode()" />
			</spartan-tabs>

			<spartan-section-sub-heading id="installation">Installation</spartan-section-sub-heading>
			<spartan-cli-tabs
				class="mt-4"
				nxCode="npx nx g @spartan-ng/cli:ui code-block"
				ngCode="ng g @spartan-ng/cli:ui code-block"
			/>
			<p class="${hlmP}">
				Syntax highlighting uses
				<a class="underline" href="https://shiki.style" target="_blank" rel="noreferrer">Shiki</a>
				, which is installed with the component. Blocks without a
				<code class="${hlmCode}">language</code>
				render plain text. If you copy the component manually, install it with
				<code class="${hlmCode}">pnpm add shiki</code>
				.
			</p>

			<spartan-section-sub-heading id="usage">Usage</spartan-section-sub-heading>
			<div class="mt-4 space-y-4">
				<spartan-code [code]="_imports" />
				<spartan-code [code]="_codeSkeleton" />
			</div>

			<spartan-section-sub-heading id="composition">Composition</spartan-section-sub-heading>
			<pre
				class="bg-muted/40 text-muted-foreground mt-4 overflow-auto rounded-md p-4 font-mono text-sm leading-relaxed"
				>{{ _composition }}</pre
			>
			<p class="${hlmP}">
				<code class="${hlmCode}">hlmCodeBlockContent</code>
				takes the code as a string through
				<code class="${hlmCode}">[code]</code>
				or renders projected
				<code class="${hlmCode}">hlmCodeBlockLine</code>
				elements. Use lines when you need line variants or highlighted tokens.
			</p>

			<spartan-section-sub-heading id="features">Features</spartan-section-sub-heading>
			<ul class="my-6 ml-6 list-disc">
				<li class="mt-2">
					<strong>It copies cleanly.</strong>
					Line numbers and diff markers are left out of a selection, and blank lines survive the copy.
				</li>
				<li class="mt-2">
					<strong>It reads left to right.</strong>
					The content is always
					<code class="${hlmCode}">dir="ltr"</code>
					and the header follows the page direction.
				</li>
				<li class="mt-2">
					<strong>It fits where code shows up.</strong>
					Use it in a message, a markdown fence, a Trace line, Tabs, a Dialog or a
					<code class="${hlmCode}">typeset</code>
					container.
				</li>
				<li class="mt-2">
					<strong>It scrolls by keyboard.</strong>
					The content is focusable, and floating actions show on focus as well as on hover.
				</li>
			</ul>

			<spartan-section-sub-heading id="examples">Examples</spartan-section-sub-heading>

			<h3 id="basic" spartanH4>Basic</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-basic />
				</div>
				<spartan-code secondTab [code]="_basicCode()" />
			</spartan-tabs>

			<h3 id="header" spartanH4>Header</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-header />
				</div>
				<spartan-code secondTab [code]="_headerCode()" />
			</spartan-tabs>

			<h3 id="actions" spartanH4>Actions</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-actions />
				</div>
				<spartan-code secondTab [code]="_actionsCode()" />
			</spartan-tabs>

			<h3 id="floating-actions" spartanH4>Floating Actions</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-floating-actions />
				</div>
				<spartan-code secondTab [code]="_floatingActionsCode()" />
			</spartan-tabs>

			<h3 id="line-numbers" spartanH4>Line Numbers</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-line-numbers />
				</div>
				<spartan-code secondTab [code]="_lineNumbersCode()" />
			</spartan-tabs>

			<h3 id="start-line" spartanH4>Start Line</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-start-line />
				</div>
				<spartan-code secondTab [code]="_startLineCode()" />
			</spartan-tabs>

			<h3 id="wrap" spartanH4>Wrap</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-wrap />
				</div>
				<spartan-code secondTab [code]="_wrapCode()" />
			</spartan-tabs>

			<h3 id="highlighted-lines" spartanH4>Highlighted Lines</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-highlighted-lines />
				</div>
				<spartan-code secondTab [code]="_highlightedLinesCode()" />
			</spartan-tabs>

			<h3 id="diff" spartanH4>Diff</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-diff />
				</div>
				<spartan-code secondTab [code]="_diffCode()" />
			</spartan-tabs>

			<h3 id="height" spartanH4>Height</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-height />
				</div>
				<spartan-code secondTab [code]="_heightCode()" />
			</spartan-tabs>

			<h3 id="show-more" spartanH4>Show More</h3>
			<p class="${hlmP} mb-2">
				<code class="${hlmCode}">hlmCodeBlockFooter</code>
				is a slot below the content. For Show More, cap the content while it is collapsed and put a ghost
				<code class="${hlmCode}">xs</code>
				button in the footer. Point
				<code class="${hlmCode}">aria-controls</code>
				at the
				<code class="${hlmCode}">id</code>
				of
				<code class="${hlmCode}">hlmCodeBlockContent</code>
				.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-show-more />
				</div>
				<spartan-code secondTab [code]="_showMoreCode()" />
			</spartan-tabs>

			<h3 id="max-height" spartanH4>Max Height</h3>
			<p class="${hlmP} mb-2">
				To keep a long block from taking over the page, raise the cap instead of removing it. The expanded content
				scrolls, and the edges fade as you scroll:
				<code class="${hlmCode}">max-h-96 scroll-fade-y</code>
				.
			</p>

			<h3 id="size" spartanH4>Size</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-size />
				</div>
				<spartan-code secondTab [code]="_sizeCode()" />
			</spartan-tabs>

			<h3 id="destructive" spartanH4>Destructive</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-destructive />
				</div>
				<spartan-code secondTab [code]="_destructiveCode()" />
			</spartan-tabs>

			<h3 id="trace" spartanH4>Trace</h3>
			<p class="${hlmP} mb-2">
				Put a
				<code class="${hlmCode}">hlmCodeBlock</code>
				with
				<code class="${hlmCode}">size="sm"</code>
				in
				<code class="${hlmCode}">hlmTraceCollapsibleContent</code>
				for tool and terminal output. Add
				<code class="${hlmCode}">wrap</code>
				and a
				<code class="${hlmCode}">max-h-64</code>
				class to
				<code class="${hlmCode}">hlmCodeBlockContent</code>
				so long output wraps and scrolls inside the trace. The block sets its own text color, so the trace content does
				not mute it.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-trace />
				</div>
				<spartan-code secondTab [code]="_traceCode()" />
			</spartan-tabs>

			<h3 id="tabs" spartanH4>Tabs</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-tabs />
				</div>
				<spartan-code secondTab [code]="_tabsCode()" />
			</spartan-tabs>

			<h3 id="message" spartanH4>Message</h3>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-message />
				</div>
				<spartan-code secondTab [code]="_messageCode()" />
			</spartan-tabs>

			<h3 id="typeset" spartanH4>Typeset</h3>
			<p class="${hlmP} mb-2">
				A
				<code class="${hlmCode}">hlmCodeBlock</code>
				inside a
				<code class="${hlmCode}">typeset</code>
				container keeps its own styles and gets the same space above as a paragraph.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-typeset />
				</div>
				<spartan-code secondTab [code]="_typesetCode()" />
			</spartan-tabs>

			<spartan-header-rtl />
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanRtlCodePreview firstTab>
					<spartan-code-block-rtl-preview />
				</div>
				<spartan-code secondTab [code]="_rtlCode()" />
			</spartan-tabs>

			<spartan-section-sub-heading id="syntax-highlighting">Syntax Highlighting</spartan-section-sub-heading>
			<p class="${hlmP}">
				<code class="${hlmCode}">injectHighlightedCode</code>
				highlights with
				<a class="underline" href="https://shiki.style" target="_blank" rel="noreferrer">Shiki</a>
				and returns one HTML string per line. Render each line with
				<code class="${hlmCode}">hlmCodeBlockLine [html]="line"</code>
				.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-syntax-highlighting />
				</div>
				<spartan-code secondTab [code]="_syntaxHighlightingCode()" />
			</spartan-tabs>
			<spartan-code class="mt-4" [code]="_syntaxHighlightingUsage" />

			<h3 id="languages" spartanH4>Languages</h3>
			<p class="${hlmP} mb-2">
				Each language loads the first time it is used. To add a language, edit the list in the
				<code class="${hlmCode}">highlighter.ts</code>
				file in your generated code-block directory. Library contributors edit
				<code class="${hlmCode}">libs/helm/code-block/src/lib/highlighter.ts</code>
				instead. A language that is not in the list renders as plain text.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-languages />
				</div>
				<spartan-code secondTab [code]="_languagesCode()" />
			</spartan-tabs>

			<h3 id="terminal-output" spartanH4>Terminal Output</h3>
			<p class="${hlmP} mb-2">
				Pass
				<code class="${hlmCode}">"ansi"</code>
				as the language to render the colors in terminal output. Without it, escape codes show as text.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-ansi />
				</div>
				<spartan-code secondTab [code]="_ansiCode()" />
			</spartan-tabs>

			<h3 id="server-rendering" spartanH4>Server Rendering</h3>
			<p class="${hlmP} mb-2">
				<code class="${hlmCode}">highlightCode</code>
				is async and works during server rendering, so Shiki stays out of the client bundle until a block needs it.
			</p>
			<spartan-code [code]="_serverRenderingUsage" />

			<h3 id="streaming" spartanH4>Streaming</h3>
			<p class="${hlmP} mb-2">
				Pass getters or signals as the code and the language. The lines follow the code as it grows, so the block
				updates while a response streams in.
			</p>
			<spartan-tabs firstTab="Preview" secondTab="Code">
				<div spartanCodePreview firstTab>
					<spartan-code-block-streaming />
				</div>
				<spartan-code secondTab [code]="_streamingCode()" />
			</spartan-tabs>

			<h3 id="inject-highlighted-code" spartanH4>injectHighlightedCode</h3>
			<p class="${hlmP} mb-2">
				Call it in an injection context. It returns a
				<code class="${hlmCode}">Signal&lt;SafeHtml[]&gt;</code>
				with one entry per line. It returns plain lines while the highlighter loads, and for a language that is not
				registered.
			</p>
			<div class="overflow-x-auto">
				<table class="w-full text-sm">
					<thead class="border-b text-left">
						<tr>
							<th class="text-muted-foreground py-2 pe-4 font-medium">Argument</th>
							<th class="text-muted-foreground py-2 pe-4 font-medium">Type</th>
							<th class="text-muted-foreground py-2 font-medium">Description</th>
						</tr>
					</thead>
					<tbody>
						<tr class="border-b">
							<td class="py-2 pe-4"><code class="${hlmCode}">code</code></td>
							<td class="py-2 pe-4"><code class="${hlmCode}">() =&gt; string | null | undefined</code></td>
							<td class="py-2">The code to highlight, as a getter or signal.</td>
						</tr>
						<tr>
							<td class="py-2 pe-4"><code class="${hlmCode}">language</code></td>
							<td class="py-2 pe-4"><code class="${hlmCode}">() =&gt; string | null | undefined</code></td>
							<td class="py-2">A language or alias from the highlighter list, or "ansi".</td>
						</tr>
					</tbody>
				</table>
			</div>

			<spartan-section-sub-heading id="accessibility">Accessibility</spartan-section-sub-heading>
			<ul class="my-6 ml-6 list-disc">
				<li class="mt-2">
					<code class="${hlmCode}">hlmCodeBlockContent</code>
					is a
					<code class="${hlmCode}">pre</code>
					with a
					<code class="${hlmCode}">code</code>
					element and always sets
					<code class="${hlmCode}">dir="ltr"</code>
					, so code reads left to right on an RTL page.
				</li>
				<li class="mt-2">
					<code class="${hlmCode}">hlmCodeBlockContent</code>
					has
					<code class="${hlmCode}">tabindex="0"</code>
					, so keyboard users can focus and scroll it. Pass
					<code class="${hlmCode}">tabindex="-1"</code>
					to remove the tab stop.
				</li>
				<li class="mt-2">
					Floating actions show when focus is inside the block, not only on hover, so keyboard users can reach them.
				</li>
				<li class="mt-2">Line numbers are hidden from screen readers.</li>
				<li class="mt-2">
					Diff lines carry a
					<code class="${hlmCode}">+</code>
					or
					<code class="${hlmCode}">−</code>
					marker as well as a tint, so the change does not rely on color.
				</li>
				<li class="mt-2">
					Give a wrap toggle
					<code class="${hlmCode}">aria-pressed</code>
					and a Show More button
					<code class="${hlmCode}">aria-expanded</code>
					plus
					<code class="${hlmCode}">aria-controls</code>
					so their state is announced.
				</li>
			</ul>

			<spartan-section-sub-heading id="hlm-api">Helm API</spartan-section-sub-heading>
			<spartan-ui-api-docs docType="helm" />

			<spartan-page-bottom-nav>
				<spartan-page-bottom-nav-link href="collapsible" label="Collapsible" />
				<spartan-page-bottom-nav-link direction="previous" href="checkbox" label="Checkbox" />
			</spartan-page-bottom-nav>
		</section>
		<spartan-page-nav />
	`,
})
export default class CodeBlockPage {
	constructor() {
		injectComponentDocs();
	}

	private readonly _snippets = inject(PrimitiveSnippetsService).getSnippets('code-block');
	protected readonly _defaultCode = computed(() => this._snippets()['default']);
	protected readonly _basicCode = computed(() => this._snippets()['basic']);
	protected readonly _headerCode = computed(() => this._snippets()['header']);
	protected readonly _actionsCode = computed(() => this._snippets()['actions']);
	protected readonly _floatingActionsCode = computed(() => this._snippets()['floatingActions']);
	protected readonly _lineNumbersCode = computed(() => this._snippets()['lineNumbers']);
	protected readonly _startLineCode = computed(() => this._snippets()['startLine']);
	protected readonly _wrapCode = computed(() => this._snippets()['wrap']);
	protected readonly _highlightedLinesCode = computed(() => this._snippets()['highlightedLines']);
	protected readonly _diffCode = computed(() => this._snippets()['diff']);
	protected readonly _heightCode = computed(() => this._snippets()['height']);
	protected readonly _showMoreCode = computed(() => this._snippets()['showMore']);
	protected readonly _sizeCode = computed(() => this._snippets()['size']);
	protected readonly _destructiveCode = computed(() => this._snippets()['destructive']);
	protected readonly _traceCode = computed(() => this._snippets()['trace']);
	protected readonly _tabsCode = computed(() => this._snippets()['tabs']);
	protected readonly _messageCode = computed(() => this._snippets()['message']);
	protected readonly _typesetCode = computed(() => this._snippets()['typeset']);
	protected readonly _rtlCode = computed(() => this._snippets()['rtl']);
	protected readonly _syntaxHighlightingCode = computed(() => this._snippets()['syntaxHighlighting']);
	protected readonly _languagesCode = computed(() => this._snippets()['languages']);
	protected readonly _ansiCode = computed(() => this._snippets()['ansi']);
	protected readonly _streamingCode = computed(() => this._snippets()['streaming']);
	protected readonly _imports = defaultImports;
	protected readonly _codeSkeleton = defaultSkeleton;

	protected readonly _syntaxHighlightingUsage = `const code = \`{ "temperature": 18 }\`;
const lines = injectHighlightedCode(() => code, () => 'json');

<pre hlmCodeBlockContent lineNumbers>
  @for (line of lines(); track $index) {
    <span hlmCodeBlockLine [html]="line"></span>
  }
</pre>`;

	protected readonly _serverRenderingUsage = `import { highlightCode } from '@spartan-ng/helm/code-block';

// injectHighlightedCode already runs during SSR. Use highlightCode outside a component,
// for example in a route resolver or a build script.
const lines = await highlightCode(code, 'tsx');`;

	protected readonly _composition = `hlmCodeBlock
├── hlmCodeBlockHeader
│   ├── hlmCodeBlockTitle
│   └── hlmCodeBlockActions
│       └── hlmCodeBlockCopyButton
├── hlmCodeBlockActions (floating, when there is no header)
├── hlmCodeBlockContent
│   └── hlmCodeBlockLine
└── hlmCodeBlockFooter`;
}
