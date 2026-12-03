import { computed, inject, resource, type Signal } from '@angular/core';
import { DomSanitizer, type SafeHtml } from '@angular/platform-browser';
import { escapeHtml, normalizeCode } from './code-block-utils';

/**
 * Returns one highlighted HTML string per line, or plain lines until the language loads.
 * Call it in an injection context and pass getters or signals.
 */
export function injectHighlightedCode(
	code: () => string | null | undefined,
	language: () => string | null | undefined,
): Signal<SafeHtml[]> {
	const sanitizer = inject(DomSanitizer);

	// Shiki caches languages, so this loads once per language.
	const highlighter = resource({
		params: () => language() ?? undefined,
		// Lazy import keeps Shiki out of chunks that only use plain blocks.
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

		// Blank lines are empty strings; `hlmCodeBlockLine` renders the newline.
		const toLine = (line: string) => (line === '' ? '' : sanitizer.bypassSecurityTrustHtml(line));

		// Plain fallback while Shiki loads, or for an unknown language.
		if (!instance) {
			return codeValue.split('\n').map((line) => toLine(escapeHtml(line)));
		}

		return instance.highlight(codeValue).lines.map(toLine);
	});
}
