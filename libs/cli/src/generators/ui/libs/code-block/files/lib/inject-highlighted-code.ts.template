import { computed, inject, resource, type Signal } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { escapeHtml, normalizeCode } from './code-block-utils';

/**
 * Highlights code with Shiki and returns one HTML string per line.
 *
 * Call it in an injection context, like any other `inject*` function:
 *
 * ```ts
 * readonly lines = injectHighlightedCode(this.code, this.language);
 * ```
 *
 * Pass getters or signals so the result follows the code as it changes. Read `lines()` in the
 * template and render each entry with `hlmCodeBlockLine [html]="line"`.
 *
 * It returns plain lines while the highlighter loads, and for a language that is not
 * registered.
 */
export function injectHighlightedCode(
	code: () => string | null | undefined,
	language: () => string | null | undefined,
): Signal<SafeHtml[]> {
	const sanitizer = inject(DomSanitizer);

	// The language is the only async part, and Shiki caches it, so this loads once per language
	// instead of once per code change.
	const highlighter = resource({
		params: () => language() ?? undefined,
		// Imported lazily so importing the hook (for example through `HlmCodeBlockContent`)
		// does not pull Shiki into the chunk used by plain code blocks.
		loader: async ({ params }) => {
			const { loadHighlighter } = await import('./highlighter');
			return loadHighlighter(params);
		},
	});

	return computed(() => {
		const value = code();
		if (value == null) return [];

		const codeValue = normalizeCode(value);
		// `value()` throws when the language chunk failed to load; fall back to plain text.
		const instance = highlighter.hasValue() ? highlighter.value() : null;

		// A blank line is an empty string so `hlmCodeBlockLine` can keep its newline.
		const toLine = (line: string) => (line === '' ? '' : sanitizer.bypassSecurityTrustHtml(line));

		// Plain fallback while Shiki loads, or for a language that is not registered.
		if (!instance) {
			return codeValue.split('\n').map((line) => toLine(escapeHtml(line)));
		}

		// Tokenizing is synchronous, so streaming code only costs a re-tokenize, not a reload.
		return instance.highlight(codeValue).lines.map(toLine);
	});
}
