import { createHighlighterCore, type GrammarState, type HighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';

/**
 * Languages are registered here, not bundled. Each entry is a dynamic import, so a language
 * only downloads the first time it is used. Add a language by adding an entry and, when the
 * name differs, an alias below. Anything missing renders as plain text.
 */
const LANGUAGES = {
	bash: () => import('shiki/langs/shellscript.mjs'),
	css: () => import('shiki/langs/css.mjs'),
	diff: () => import('shiki/langs/diff.mjs'),
	html: () => import('shiki/langs/html.mjs'),
	javascript: () => import('shiki/langs/javascript.mjs'),
	json: () => import('shiki/langs/json.mjs'),
	jsx: () => import('shiki/langs/jsx.mjs'),
	markdown: () => import('shiki/langs/markdown.mjs'),
	python: () => import('shiki/langs/python.mjs'),
	sql: () => import('shiki/langs/sql.mjs'),
	tsx: () => import('shiki/langs/tsx.mjs'),
	typescript: () => import('shiki/langs/typescript.mjs'),
	yaml: () => import('shiki/langs/yaml.mjs'),
} as const;

type CodeBlockLanguage = keyof typeof LANGUAGES;

const ALIASES: Record<string, CodeBlockLanguage> = {
	js: 'javascript',
	md: 'markdown',
	py: 'python',
	sh: 'bash',
	shell: 'bash',
	shellscript: 'bash',
	ts: 'typescript',
	yml: 'yaml',
	zsh: 'bash',
};

const THEMES = { light: 'github-light', dark: 'github-dark' } as const;

let highlighter: Promise<HighlighterCore> | undefined;

function getHighlighter(): Promise<HighlighterCore> {
	highlighter ??= createHighlighterCore({
		themes: [import('shiki/themes/github-light.mjs'), import('shiki/themes/github-dark.mjs')],
		langs: [],
		engine: createJavaScriptRegexEngine({ forgiving: true }),
	});

	return highlighter;
}

export function escapeHtml(value: string): string {
	return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Drops one trailing newline; it would otherwise render as an extra empty line. */
export function normalizeCode(code: string): string {
	return code.endsWith('\n') ? code.slice(0, -1) : code;
}

function renderToken(token: { content: string; htmlStyle?: Record<string, string | number> }): string {
	const content = escapeHtml(token.content);
	const style = token.htmlStyle
		? Object.entries(token.htmlStyle)
				.map(([property, value]) => `${property}:${value}`)
				.join(';')
		: undefined;

	return style
		? `<span class="text-(--shiki-light) dark:text-(--shiki-dark)" style="${style}">${content}</span>`
		: content;
}

/** One highlighted line of code, as HTML. */
export type HighlightedCode = { lines: string[]; state?: GrammarState };

/** A highlighter bound to one language. */
export type CodeBlockHighlighter = {
	/**
	 * Highlights code and returns one HTML string per line, plus the grammar state after the
	 * last line. Pass that state back to continue where the previous call left off, which is
	 * what keeps streaming output cheap.
	 */
	highlight(code: string, state?: GrammarState): HighlightedCode;
};

/**
 * Loads a language and returns a highlighter for it, or `null` for a language that is not
 * registered. `ansi` is supported without a grammar and renders terminal colors.
 */
export async function loadHighlighter(language: string): Promise<CodeBlockHighlighter | null> {
	const name = language.trim().toLowerCase();
	const lang = name === 'ansi' ? 'ansi' : name in LANGUAGES ? (name as CodeBlockLanguage) : ALIASES[name];

	if (!lang) return null;

	const shiki = await getHighlighter();

	if (lang !== 'ansi' && !shiki.getLoadedLanguages().includes(lang)) {
		await shiki.loadLanguage(LANGUAGES[lang]());
	}

	return {
		highlight(code, state) {
			const tokenize = (text: string) =>
				shiki.codeToTokens(text, {
					lang,
					themes: THEMES,
					defaultColor: false,
					grammarState: state,
				}).tokens;

			// ANSI has no grammar state, so each line is tokenized on its own and gets the same
			// colors whether it arrives in one piece or streams.
			const tokens = lang === 'ansi' ? code.split('\n').flatMap((line) => tokenize(line)) : tokenize(code);

			return {
				lines: tokens.map((line) => line.map(renderToken).join('')),
				state: shiki.getLastGrammarState(tokens),
			};
		},
	};
}

/**
 * Highlights code with Shiki and returns one HTML string per line.
 *
 * The highlighter runs its JavaScript engine, so there is no WASM to load, and it works during
 * server rendering as well as in the browser. A language that is not registered returns `null`
 * so the caller can fall back to plain text.
 */
export async function highlightCode(code: string, language: string): Promise<string[] | null> {
	const highlighter = await loadHighlighter(language);
	return highlighter ? highlighter.highlight(normalizeCode(code)).lines : null;
}
