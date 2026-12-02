import { computed, inject, resource, type Signal } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { escapeHtml, highlightCode, normalizeCode } from './highlighter';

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

	const highlighted = resource({
		params: () => {
			const value = code();
			const lang = language();
			return value != null && lang ? { code: value, language: lang } : undefined;
		},
		// The language is loaded once and cached by Shiki; the whole block is re-tokenized
		// whenever the code or language changes.
		loader: ({ params }) => highlightCode(params.code, params.language),
	});

	return computed(() => {
		const value = code();
		if (value == null) return [];

		const lines = highlighted.value();
		if (lines) return lines.map((line) => sanitizer.bypassSecurityTrustHtml(line));

		// Plain fallback while Shiki loads, or for a language that is not registered.
		return normalizeCode(value)
			.split('\n')
			.map((line) => sanitizer.bypassSecurityTrustHtml(escapeHtml(line)));
	});
}
