import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { Markdown } from './message--markdown.example';

const render = (content: string) => {
	const fixture = TestBed.createComponent(Markdown);
	fixture.componentRef.setInput('content', content);
	fixture.detectChanges();

	const element = fixture.nativeElement as HTMLElement;
	return {
		element,
		text: () => (element.textContent ?? '').replace(/\s+/g, ' ').trim(),
		update: (next: string) => {
			fixture.componentRef.setInput('content', next);
			fixture.detectChanges();
		},
	};
};

describe('Markdown', () => {
	it('renders paragraphs, emphasis and inline code', () => {
		const { element } = render('Open `site-header.tsx` and press **Esc** to close.');

		expect(element.querySelector('p > code')?.textContent).toBe('site-header.tsx');
		expect(element.querySelector('strong')?.textContent).toBe('Esc');
	});

	it('sends fenced code to Code Block with a copy button', () => {
		const { element } = render('Run:\n\n```bash\nnpx shadcn add dialog\n```\n\nThen reload.');

		expect(element.querySelector('[data-slot="code-block-content"]')?.textContent).toContain('npx shadcn add dialog');
		expect(element.querySelector('[data-slot="code-block-copy-button"]')).not.toBeNull();
		expect(element.querySelector('pre > code.language-bash')).toBeNull();
		expect(element.textContent).toContain('Then reload.');
	});

	it('keeps an unfinished code fence in Code Block while it streams', () => {
		const { element } = render('Run:\n\n```bash\nnpx shad');

		expect(element.querySelector('[data-slot="code-block-content"]')?.textContent).toContain('npx shad');
		expect(element.textContent).not.toContain('```');
	});

	it.each([
		['bold', 'Press **Esc to', 'strong'],
		['italic', 'Press *Esc to', 'em'],
		['inline code', 'Open `site-header', 'code'],
		['a link', 'See [the docs](https://sp', 'a'],
	])('never shows the raw syntax of unfinished %s', (_, partial, tag) => {
		const { element, text } = render(partial);

		expect(element.querySelector(tag)).not.toBeNull();
		expect(text()).not.toMatch(/\*|`|\]\(/);
	});

	it('shows every word-by-word prefix of a reply without raw syntax', () => {
		const reply = 'Install **Dialog**, then open `site-header.tsx`.\n\n- one\n- two\n\n```ts\nconst a = 1;\n```\n';
		const { text, update } = render('');

		for (const word of reply.split(/(?<= )/).reduce<string[]>((all, word) => [...all, (all.at(-1) ?? '') + word], [])) {
			update(word);
			expect(text()).not.toMatch(/\*\*|```/);
		}
	});

	it('removes scripts, event handlers and javascript links', () => {
		const { element } = render(
			'<script>alert(1)</script><img src="x" onerror="alert(1)">\n\n[click](javascript:alert(1))\n\n<a href="javascript:alert(1)">y</a>',
		);

		expect(element.querySelector('script')).toBeNull();
		expect(element.querySelector('[onerror]')).toBeNull();
		expect(element.querySelector('a[href^="javascript"]')).toBeNull();
	});

	it('updates in place when the content grows', () => {
		const { element, text, update } = render('One');
		const first = element.querySelector('div');

		update('One two');

		expect(text()).toBe('One two');
		expect(element.querySelector('div')).toBe(first);
	});
});
