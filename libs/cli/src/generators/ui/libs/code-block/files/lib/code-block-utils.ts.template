/** Small helpers shared by the highlighter and the hook. No Shiki import here. */

export function escapeHtml(value: string): string {
	return value.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

/** Drops one trailing newline; it would otherwise render as an extra empty line. */
export function normalizeCode(code: string): string {
	return code.endsWith('\n') ? code.slice(0, -1) : code;
}
