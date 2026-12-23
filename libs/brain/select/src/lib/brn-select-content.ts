import { afterNextRender, computed, DestroyRef, Directive, ElementRef, inject, signal } from '@angular/core';
import { injectBrnSelectBase } from './brn-select.token';

// We use 8px and 15ms to create a smooth scrolling effect.
// 15ms is slightly faster than 60fps (16.6ms), ensuring a smooth animation loop.
const SCROLLBY_PIXEL = 8;

@Directive({
	selector: '[brnSelectContent]',
	exportAs: 'brnSelectContent',
	host: {
		'[attr.data-state]': '_dataState()',
		'[style.--brn-select-width.px]': '_selectWidth()',
		'(scroll)': 'handleScroll()',
	},
})
export class BrnSelectContent {
	private readonly _select = injectBrnSelectBase();

	protected readonly _selectWidth = this._select.triggerWidth;

	private readonly _elementRef = inject(ElementRef<HTMLElement>);

	private readonly _destroyRef = inject(DestroyRef);

	/** The last known scroll position, used to restore it when the overlay repositions. */
	private _scrollTop = 0;

	private readonly _scrollUp = signal(false);

	public readonly showScrollUp = this._scrollUp.asReadonly();

	private readonly _scrollDown = signal(false);

	public readonly showScrollDown = this._scrollDown.asReadonly();

	protected readonly _dataState = computed<'open' | 'closed'>(() => (this._select.isExpanded() ? 'open' : 'closed'));

	constructor() {
		afterNextRender(() => {
			this._checkScroll();
			this._observeResize();
			this._keepScrollPosition();
		});
	}

	public handleScroll() {
		this._checkScroll();
	}

	private _observeResize() {
		if (typeof ResizeObserver === 'undefined') return;

		const content: HTMLElement = this._elementRef.nativeElement;
		let frame = 0;
		let revealed = false;

		const scheduleCheck = () => {
			// Showing a scroll button can resize the observed elements, so wait for the next frame to avoid
			// "ResizeObserver loop completed with undelivered notifications".
			cancelAnimationFrame(frame);
			frame = requestAnimationFrame(() => this._checkScroll());
		};

		const observer = new ResizeObserver(() => {
			// The active option can be scrolled into view before the overlay limits the panel height. Reveal it
			// again on the first notification, but not later, so the user's scroll position doesn't jump.
			if (!revealed) {
				revealed = true;
				this._select.keyManager.activeItem?.setActiveStyles();
				this._scrollTop = content.scrollTop;
			}

			scheduleCheck();
		});

		observer.observe(content);

		// Once the panel has reached its maximum height, new options only resize the list.
		let list = content.querySelector('[role="listbox"]');
		if (list) observer.observe(list);

		const listObserver = new MutationObserver(() => {
			const nextList = content.querySelector('[role="listbox"]');
			if (nextList === list) return;

			if (list) observer.unobserve(list);
			list = nextList;
			if (list) observer.observe(list);
			scheduleCheck();
		});
		listObserver.observe(content, { childList: true, subtree: true });

		this._destroyRef.onDestroy(() => {
			listObserver.disconnect();
			observer.disconnect();
			cancelAnimationFrame(frame);
		});
	}

	/**
	 * To measure the panel, the overlay lifts its height limit on every reposition. If all options fit
	 * without the limit, the browser resets the scroll position to 0, so put it back before the next paint.
	 */
	private _keepScrollPosition() {
		const content: HTMLElement = this._elementRef.nativeElement;
		const pane = content.closest('.cdk-overlay-pane');
		if (!pane) return;

		const observer = new MutationObserver(() => {
			if (content.scrollTop < this._scrollTop) {
				content.scrollTop = this._scrollTop;
			}
		});

		observer.observe(pane, { attributes: true, attributeFilter: ['style'] });
		this._destroyRef.onDestroy(() => observer.disconnect());
	}

	private _checkScroll() {
		const { scrollTop, scrollHeight, clientHeight } = this._elementRef.nativeElement;

		this._scrollTop = scrollTop;
		this._scrollUp.set(scrollTop > 0);

		const maxScroll = scrollHeight - clientHeight;
		this._scrollDown.set(Math.ceil(scrollTop) < maxScroll);
	}

	public scrollBy(top: number) {
		const content = this._elementRef.nativeElement;
		// Scroll anchoring may already have moved the content, so start from the last known position.
		content.scrollTop = this._scrollTop + top;
		this._scrollTop = content.scrollTop;
	}

	public scrollDown(stop: () => void) {
		const content = this._elementRef.nativeElement;
		content.scrollBy({
			top: SCROLLBY_PIXEL,
			behavior: 'auto',
		});

		const { scrollTop, scrollHeight, clientHeight } = content;
		this._scrollTop = scrollTop;
		const maxScroll = scrollHeight - clientHeight;

		if (Math.ceil(scrollTop) >= maxScroll) {
			stop();
		}
	}

	public scrollUp(stop: () => void) {
		const content = this._elementRef.nativeElement;
		content.scrollBy({
			top: -SCROLLBY_PIXEL,
			behavior: 'auto',
		});

		this._scrollTop = content.scrollTop;
		if (this._scrollTop === 0) {
			stop();
		}
	}
}
