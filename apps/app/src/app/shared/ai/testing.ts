/** Helpers for the AI Elements specs. Only spec files import this. */
import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import type { Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { vi } from 'vitest';

const normalize = (value: string | null | undefined) => (value ?? '').replace(/\s+/g, ' ').trim();

/** Renders a demo and reads it the way a person would: by its text and button labels. */
export function mountDemo<T>(component: Type<T>) {
	const fixture = TestBed.createComponent(component);
	fixture.detectChanges();

	const element = fixture.nativeElement as HTMLElement;
	const text = () => normalize(element.textContent);

	const button = (label: string, root: ParentNode = element) =>
		Array.from(root.querySelectorAll('button')).find(
			(candidate) => candidate.getAttribute('aria-label') === label || normalize(candidate.textContent) === label,
		);

	const click = (label: string, root?: ParentNode) => {
		const target = button(label, root);
		if (!target) throw new Error(`No button "${label}"`);
		target.click();
		fixture.detectChanges();
	};

	/** Lets scripted delays pass. Needs `vi.useFakeTimers()`. */
	const advance = async (ms: number) => {
		await vi.advanceTimersByTimeAsync(ms);
		fixture.detectChanges();
	};

	const lines = () =>
		Array.from(element.querySelectorAll('[data-slot="trace-line"]')).map((line) => ({
			title: normalize(line.querySelector('[data-slot="trace-title"]')?.textContent),
			status: line.getAttribute('data-status'),
		}));

	/** `aria-expanded` of every collapsible trigger, in document order. */
	const expanded = () =>
		Array.from(element.querySelectorAll('[data-slot="trace-collapsible-trigger"]')).map(
			(trigger) => trigger.getAttribute('aria-expanded') === 'true',
		);

	return { fixture, element, text, button, click, advance, lines, expanded };
}

/** Gives jsdom the browser APIs the docs components use. Pair it with `vi.unstubAllGlobals()`. */
export function stubBrowserApis(): void {
	Object.defineProperty(window, 'matchMedia', {
		configurable: true,
		writable: true,
		value: (query: string) => ({
			matches: false,
			media: query,
			addEventListener: () => undefined,
			removeEventListener: () => undefined,
			addListener: () => undefined,
			removeListener: () => undefined,
			dispatchEvent: () => false,
		}),
	});

	const Observer = class {
		observe(): void {
			return undefined;
		}
		unobserve(): void {
			return undefined;
		}
		disconnect(): void {
			return undefined;
		}
		takeRecords(): [] {
			return [];
		}
	};
	vi.stubGlobal('IntersectionObserver', Observer);
	vi.stubGlobal('ResizeObserver', Observer);
}

/** Renders a docs page through the router, with the data its `.server.ts` would load. */
export async function renderDocsPage(page: Type<unknown>, snippets: Record<string, Record<string, string>> = {}) {
	stubBrowserApis();

	const load = {
		docsData: {},
		primitivesData: snippets,
		manualInstallSnippets: {},
		stackblitzMeta: {},
	};

	TestBed.configureTestingModule({
		providers: [
			provideRouter([{ path: '', component: page, data: { load } }]),
			provideHttpClient(),
			provideHttpClientTesting(),
		],
	});

	const harness = await RouterTestingHarness.create('/');
	const element = harness.routeNativeElement!;

	return {
		element,
		heading: normalize(element.querySelector('h1')?.textContent),
		sections: Array.from(element.querySelectorAll('spartan-section-sub-heading')).map((heading) => heading.id),
		text: normalize(element.textContent),
		links: Array.from(element.querySelectorAll('a')).map((anchor) => anchor.getAttribute('href')),
	};
}
