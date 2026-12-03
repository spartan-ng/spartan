import { createHighlighterCore, type GrammarState, type HighlighterCore } from 'shiki/core';
import { createJavaScriptRegexEngine } from 'shiki/engine/javascript';
import { escapeHtml, normalizeCode } from './code-block-utils';

export { escapeHtml, normalizeCode } from './code-block-utils';

// Loaded on first use; add an entry (and an alias when the name differs) for a new language.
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
	/** Returns HTML per line and the grammar state to resume from. */
	highlight(code: string, state?: GrammarState): HighlightedCode;
};

/** Returns a highlighter for a registered language, or `null`. */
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

			// ANSI has no grammar state, so tokenize each line on its own.
			const tokens = lang === 'ansi' ? code.split('\n').flatMap((line) => tokenize(line)) : tokenize(code);

			return {
				lines: tokens.map((line) => line.map(renderToken).join('')),
				state: shiki.getLastGrammarState(tokens),
			};
		},
	};
}

/** Highlights code with Shiki; `null` for an unknown language. */
export async function highlightCode(code: string, language: string): Promise<string[] | null> {
	const highlighter = await loadHighlighter(language);
	return highlighter ? highlighter.highlight(normalizeCode(code)).lines : null;
}
