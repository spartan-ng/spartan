import { ChangeDetectionStrategy, Component, input, provideZonelessChangeDetection } from '@angular/core';
import { axe } from '@spartan-ng/brain/testing';
import { render, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { noop } from 'rxjs';
import { vi } from 'vitest';
import { BrnSonnerToaster } from './brn-toaster';
import { BrnToastAction } from './directives/brn-toast-action';
import { toast, toastState } from './state';
import type { ToasterProps } from './types';

type ToastFn = (t: typeof toast) => void;

export type ToastTestInputs = {
	callback: ToastFn;
	theme?: ToasterProps['theme'];
	closeButton?: ToasterProps['closeButton'];
	toastOptions?: ToasterProps['toastOptions'];
};

@Component({
	selector: 'brn-sonner-test',
	imports: [BrnSonnerToaster, BrnToastAction],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<brn-sonner-toaster [theme]="theme()" [closeButton]="closeButton()" [toastOptions]="toastOptions()">
			<ng-template #successIcon>
				<svg
					xmlns="http://www.w3.org/2000/svg"
					width="24"
					height="24"
					viewBox="0 0 24 24"
					fill="none"
					stroke="currentColor"
					stroke-width="2"
					stroke-linecap="round"
					stroke-linejoin="round"
					class="lucide lucide-badge-check"
				>
					<path
						d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
					/>
					<path d="m9 12 2 2 4-4" />
				</svg>
			</ng-template>
			<ng-template brnToastAction let-action let-toast="toast">
				<button
					data-button
					[attr.data-toast-type]="toast.type"
					[style]="toast.actionButtonStyle"
					(click)="action.onClick($event)"
				>
					{{ action.label }}
				</button>
			</ng-template>
		</brn-sonner-toaster>
		<button data-testid="trigger" (click)="onClick()">Trigger</button>
	`,
})
export class ToasterTestComponent {
	public readonly callback = input.required<ToastTestInputs['callback']>();
	public readonly theme = input<ToasterProps['theme']>('light');
	public readonly closeButton = input<ToasterProps['closeButton']>(false);
	public readonly toastOptions = input<ToasterProps['toastOptions']>({});

	onClick() {
		this.callback()(toast);
	}
}

function sleep(ms: number) {
	return new Promise((resolve) => setTimeout(resolve, ms));
}
async function setup(inputs: ToastTestInputs) {
	const user = userEvent.setup();
	const returned = await render(ToasterTestComponent, {
		providers: [provideZonelessChangeDetection()],
		componentInputs: inputs,
	});
	const trigger = returned.getByTestId('trigger');

	return {
		trigger,
		user,
		...returned,
	};
}

describe('Toaster', () => {
	beforeEach(() => {
		toastState.reset();
	});

	it('should render a toast', async () => {
		const { user, trigger, container, getByText } = await setup({
			callback: (toast) => toast('Hello world'),
		});

		await user.click(trigger);
		expect(getByText('Hello world')).toBeVisible();

		const toasts = Array.from(container.querySelectorAll('[data-sonner-toast]'));
		expect(toasts.length).toBe(1);
		expect(toasts[0].querySelector('[data-sonner-progress]')).toBeNull();
	});

	it('should honor progress overrides and omit the indicator for toasts without a countdown', async () => {
		let resolvePromise: (value: string) => void = noop;
		const { fixture, container, user, trigger, getByText } = await setup({
			toastOptions: { showProgress: true, duration: Infinity },
			callback: (toast) => {
				toast('Persistent by default');
				toast('Default indicator', { duration: 4000 });
				toast('Hidden indicator', { duration: 4000, showProgress: false });
				toast.promise(new Promise<string>((resolve) => (resolvePromise = resolve)), {
					loading: 'Pending',
					success: (data) => data,
					duration: 4000,
				});
			},
		});
		const progress = (message: string) =>
			getByText(message).closest('[data-sonner-toast]')?.querySelector('[data-sonner-progress]');

		await user.click(trigger);
		expect(progress('Default indicator')).toHaveAttribute('aria-hidden', 'true');
		expect(progress('Persistent by default')).toBeNull();
		expect(progress('Hidden indicator')).toBeNull();
		expect(progress('Pending')).toBeNull();

		resolvePromise('Resolved');
		await waitFor(() => expect(progress('Resolved')).toBeInTheDocument());
		fixture.componentRef.setInput('toastOptions', { showProgress: false });
		fixture.detectChanges();
		expect(container.querySelector('[data-sonner-progress]')).toBeNull();
		toast('Individual indicator', { showProgress: true });
		fixture.detectChanges();
		expect(progress('Individual indicator')).toBeInTheDocument();
	});

	it('should pause, resume, and reset the progress and auto-close timer together', async () => {
		const { fixture, container } = await setup({ callback: noop });
		const onAutoClose = vi.fn();
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
		try {
			const id = toast('Timed toast', { showProgress: true, duration: 800, onAutoClose });
			fixture.detectChanges();

			const toaster = container.querySelector('[data-sonner-toaster]');
			const fill = container.querySelector<HTMLElement>('[data-sonner-progress] > div');
			const animationDuration = () => fill?.getAnimations()[0]?.effect?.getTiming().duration;
			const hover = (type: 'mouseenter' | 'mouseleave') => {
				toaster?.dispatchEvent(new MouseEvent(type));
				fixture.detectChanges();
			};

			expect(animationDuration()).toBe(800);
			vi.advanceTimersByTime(200);
			hover('mouseenter');
			expect(animationDuration()).toBeUndefined();
			expect(fill?.style.transform).toBe('scaleX(0.75)');
			vi.advanceTimersByTime(800);
			expect(onAutoClose).not.toHaveBeenCalled();

			hover('mouseleave');
			expect(animationDuration()).toBe(600);
			vi.advanceTimersByTime(100);
			hover('mouseenter');
			toast('Updated toast', { id, duration: 1000 });
			fixture.detectChanges();
			expect(fill?.style.transform).toBe('scaleX(1)');
			vi.advanceTimersByTime(1000);
			expect(onAutoClose).not.toHaveBeenCalled();

			hover('mouseleave');
			expect(animationDuration()).toBe(1000);
			vi.advanceTimersByTime(999);
			expect(onAutoClose).not.toHaveBeenCalled();
			vi.advanceTimersByTime(1);
			expect(onAutoClose).toHaveBeenCalledTimes(1);
			fixture.detectChanges();
			expect(container.querySelector('[data-sonner-progress]')).toBeNull();
		} finally {
			fixture.destroy();
			vi.useRealTimers();
		}
	});

	it('should not animate the countdown when reduced motion is enabled', async () => {
		const matchMedia = window.matchMedia.bind(window);
		let reducedMotionQuery: MediaQueryList | undefined;
		vi.spyOn(window, 'matchMedia').mockImplementation((query) => {
			const mediaQuery = matchMedia(query);
			if (query === '(prefers-reduced-motion: reduce)') reducedMotionQuery = mediaQuery;
			return mediaQuery;
		});

		const { fixture, container } = await setup({ callback: noop });
		const onAutoClose = vi.fn();
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
		try {
			toast('Timed toast', { showProgress: true, duration: 800, onAutoClose });
			fixture.detectChanges();
			const fill = container.querySelector<HTMLElement>('[data-sonner-progress] > div');
			expect(fill?.getAnimations()).toHaveLength(1);

			vi.advanceTimersByTime(200);
			reducedMotionQuery?.dispatchEvent(
				new MediaQueryListEvent('change', { matches: true, media: '(prefers-reduced-motion: reduce)' }),
			);
			fixture.detectChanges();
			expect(fill?.getAnimations()).toHaveLength(0);

			vi.advanceTimersByTime(599);
			expect(onAutoClose).not.toHaveBeenCalled();
			vi.advanceTimersByTime(1);
			expect(onAutoClose).toHaveBeenCalledTimes(1);
		} finally {
			fixture.destroy();
			vi.useRealTimers();
			vi.restoreAllMocks();
		}
	});

	it('should keep the countdown paused while focus moves within a toast', async () => {
		const { fixture, trigger, getByRole, getByText } = await setup({ callback: noop, closeButton: true });
		const onAutoClose = vi.fn();
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
		try {
			toast('Timed toast', {
				showProgress: true,
				duration: 800,
				onAutoClose,
				action: { label: 'Undo', onClick: noop },
			});
			fixture.detectChanges();
			const fill = getByText('Timed toast')
				.closest('[data-sonner-toast]')
				?.querySelector<HTMLElement>('[data-sonner-progress] > div');

			vi.advanceTimersByTime(200);
			getByRole('button', { name: 'Undo' }).focus();
			fixture.detectChanges();
			expect(fill?.style.transform).toBe('scaleX(0.75)');
			expect(fill?.getAnimations()).toHaveLength(0);

			getByRole('button', { name: 'Close toast' }).focus();
			fixture.detectChanges();
			vi.advanceTimersByTime(800);
			expect(onAutoClose).not.toHaveBeenCalled();

			trigger.focus();
			fixture.detectChanges();
			expect(fill?.getAnimations()[0]?.effect?.getTiming().duration).toBe(600);
			vi.advanceTimersByTime(599);
			expect(onAutoClose).not.toHaveBeenCalled();
			vi.advanceTimersByTime(1);
			expect(onAutoClose).toHaveBeenCalledTimes(1);
		} finally {
			fixture.destroy();
			vi.useRealTimers();
		}
	});

	it('should resume the countdown when an updated toast removes the focused action', async () => {
		const { fixture, container, getByRole } = await setup({ callback: noop });
		const document = container.ownerDocument;
		let activeElement: Element | null = document.body;
		Object.defineProperty(document, 'activeElement', { configurable: true, get: () => activeElement });
		const onAutoClose = vi.fn();
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
		try {
			const id = toast('Timed toast', {
				showProgress: true,
				duration: 800,
				onAutoClose,
				action: { label: 'Undo', onClick: noop },
			});
			fixture.detectChanges();
			const action = getByRole('button', { name: 'Undo' });
			const fill = container.querySelector<HTMLElement>('[data-sonner-progress] > div');

			activeElement = action;
			action.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
			fixture.detectChanges();
			vi.advanceTimersByTime(200);

			toast('Updated toast', { id, action: undefined });
			activeElement = document.body;
			fixture.detectChanges();
			expect(fill?.getAnimations()[0]?.effect?.getTiming().duration).toBe(800);
			vi.advanceTimersByTime(799);
			expect(onAutoClose).not.toHaveBeenCalled();
			vi.advanceTimersByTime(1);
			expect(onAutoClose).toHaveBeenCalledTimes(1);
		} finally {
			fixture.destroy();
			vi.useRealTimers();
			Reflect.deleteProperty(document, 'activeElement');
		}
	});

	it('should preserve a pending dismissal when the toaster is destroyed', async () => {
		const { fixture } = await setup({ callback: noop });
		const onAutoClose = vi.fn();
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
		let fixtureDestroyed = false;
		try {
			const otherId = toast('Other toast', { duration: Infinity });
			const id = toast('Timed toast', { duration: 100, onAutoClose });
			fixture.detectChanges();
			vi.advanceTimersByTime(100);
			fixture.detectChanges();
			expect(onAutoClose).toHaveBeenCalledTimes(1);

			toast('Updated other toast', { id: otherId });
			fixture.detectChanges();
			vi.advanceTimersByTime(199);
			expect(toastState.toasts().map((toast) => toast.id)).toContain(id);
			fixture.destroy();
			fixtureDestroyed = true;
			expect(toastState.toasts().map((toast) => toast.id)).toEqual([otherId]);
			vi.advanceTimersByTime(1);
			expect(onAutoClose).toHaveBeenCalledTimes(1);
		} finally {
			if (!fixtureDestroyed) fixture.destroy();
			vi.useRealTimers();
		}
	});

	it('should cancel a pending dismissal when a toast with the same ID is updated', async () => {
		const { fixture, container, getByText } = await setup({ callback: noop });
		const onAutoClose = vi.fn();
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
		try {
			const id = toast('Original toast', { duration: 100, onAutoClose });
			fixture.detectChanges();
			vi.advanceTimersByTime(100);
			fixture.detectChanges();
			expect(onAutoClose).toHaveBeenCalledTimes(1);

			const onReplacementAutoClose = vi.fn();
			toast('Replacement toast', { id, duration: 800, onAutoClose: onReplacementAutoClose });
			fixture.detectChanges();
			expect(getByText('Replacement toast')).toBeVisible();
			vi.advanceTimersByTime(200);
			fixture.detectChanges();
			expect(getByText('Replacement toast')).toBeVisible();
			expect(onReplacementAutoClose).not.toHaveBeenCalled();

			vi.advanceTimersByTime(600);
			expect(onReplacementAutoClose).toHaveBeenCalledTimes(1);
			vi.advanceTimersByTime(200);
			fixture.detectChanges();
		} finally {
			fixture.destroy();
			vi.useRealTimers();
			expect(container.querySelector('[data-sonner-toast]')).toBeNull();
		}
	});

	it('should pause the countdown while the document is hidden and resume when visible', async () => {
		const { fixture, container } = await setup({ callback: noop });
		const onAutoClose = vi.fn();
		const document = container.ownerDocument;
		let hidden = false;
		Object.defineProperty(document, 'hidden', { configurable: true, get: () => hidden });
		const setHidden = (value: boolean) => {
			hidden = value;
			document.dispatchEvent(new Event('visibilitychange'));
			fixture.detectChanges();
		};
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'performance'] });
		try {
			toast('Timed toast', { showProgress: true, duration: 800, onAutoClose });
			fixture.detectChanges();
			const fill = container.querySelector<HTMLElement>('[data-sonner-progress] > div');

			vi.advanceTimersByTime(200);
			setHidden(true);
			expect(fill?.style.transform).toBe('scaleX(0.75)');
			expect(fill?.getAnimations()).toHaveLength(0);
			vi.advanceTimersByTime(800);
			expect(onAutoClose).not.toHaveBeenCalled();

			setHidden(false);
			expect(fill?.getAnimations()[0]?.effect?.getTiming().duration).toBe(600);
			vi.advanceTimersByTime(599);
			expect(onAutoClose).not.toHaveBeenCalled();
			vi.advanceTimersByTime(1);
			expect(onAutoClose).toHaveBeenCalledTimes(1);
		} finally {
			fixture.destroy();
			vi.useRealTimers();
			Reflect.deleteProperty(document, 'hidden');
		}
	});

	it('should render each toast as a list item inside the toaster list', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => {
				toast('First toast');
				toast('Second toast');
			},
		});

		await user.click(trigger);

		const list = container.querySelector('[data-sonner-toaster]');
		expect(list).not.toBeNull();
		expect(list).toHaveAttribute('role', 'list');

		const listItems = Array.from(list?.children ?? []);
		expect(listItems).toHaveLength(2);

		for (const listItem of listItems) {
			expect(listItem.tagName).toBe('LI');
			expect(listItem).toHaveAttribute('data-sonner-toast');
			// `role="status"` is not allowed on `li`; regular toasts are announced by the toaster's live region.
			expect(listItem).not.toHaveAttribute('role');
			expect(listItem).not.toHaveAttribute('aria-live');
			// updates re-read the whole toast, not only the changed node
			expect(listItem).toHaveAttribute('aria-atomic', 'true');
		}
	});

	it('should render the polite live region before the first toast', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast('Hello world'),
		});

		const region = container.querySelector('section');
		expect(region).toHaveAttribute('aria-live', 'polite');
		expect(region).toHaveAttribute('aria-atomic', 'false');
		expect(container.querySelector('[data-sonner-toast]')).toBeNull();

		await user.click(trigger);

		// the toast is added to the existing region instead of arriving together with it
		expect(container.querySelector('section')).toBe(region);
		expect(region?.querySelector('[data-sonner-toast]')).not.toBeNull();
	});

	it('should announce important toasts assertively', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast.error('Payment failed', { important: true }),
		});

		await user.click(trigger);

		const listItem = container.querySelector('[data-sonner-toast]');
		expect(listItem).toHaveAttribute('aria-live', 'assertive');
		expect(listItem).toHaveAttribute('aria-atomic', 'true');
	});

	it('should not have accessibility violations', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) =>
				toast('Saved', {
					description: 'Your changes have been saved',
					action: { label: 'Undo', onClick: noop },
				}),
		});

		await user.click(trigger);
		await waitFor(() => expect(container.querySelector('[data-sonner-toast]')).not.toBeNull());

		expect(await axe(container)).toHaveNoViolations();
	});

	it('should show a toast with custom duration', async () => {
		const { user, trigger, queryByText } = await setup({
			callback: (toast) => toast('Custom duration', { duration: 300 }),
		});

		expect(queryByText('Custom duration')).toBeNull();

		await user.click(trigger);
		await waitFor(() => expect(queryByText('Custom duration')).not.toBeNull());

		// The 300ms custom duration must be honoured - the toast self-dismisses well within waitFor's
		// 1s budget (a default-lifetime toast would not), so this still asserts the short duration.
		await waitFor(() => expect(queryByText('Custom duration')).toBeNull());
	});

	it('should reset duration on a toast update', async () => {
		const { user, trigger, getByText, queryByText } = await setup({
			callback: (toast) => {
				const id = toast('Loading', { duration: 2000 });

				setTimeout(() => {
					toast.success('Finished loading!', { id });
				}, 1500);
			},
		});

		await user.click(trigger);
		await waitFor(() => expect(getByText('Loading')).toBeVisible());
		await sleep(1500);
		await waitFor(() => expect(queryByText('Loading')).toBeNull());
		expect(getByText('Finished loading!')).toBeVisible();
		// there would only be ~.5 seconds left on the original toast
		// so we're going to wait .5 seconds to make sure the timer is reset
		await sleep(500);
		expect(getByText('Finished loading!')).toBeVisible();
		// finally we'll wait another 1500ms to make sure the toast closes after 2 seconds
		// since the original toast had a duration of 2 seconds
		await sleep(2000);
		await waitFor(() => expect(queryByText('Finished loading!')).toBeNull());
	});

	it('should allow duration updates on toast update', async () => {
		const { user, trigger, getByText, queryByText } = await setup({
			callback: (toast) => {
				const id = toast('Loading', { duration: 2000 });

				setTimeout(() => {
					toast.success('Finished loading!', { id, duration: 4000 });
				}, 1000);
			},
		});

		await user.click(trigger);
		await waitFor(() => expect(getByText('Loading')).toBeVisible());
		await sleep(1200);
		await waitFor(() => expect(queryByText('Loading')).toBeNull());
		expect(getByText('Finished loading!')).toBeVisible();
		await sleep(2200);
		expect(getByText('Finished loading!')).toBeVisible();
	});

	it('should show correct toast content based on promise state', async () => {
		const { user, trigger, queryByText, getByText } = await setup({
			callback: (toast) =>
				toast.promise<string>(
					() =>
						new Promise((resolve) =>
							setTimeout(() => {
								resolve('Loaded');
							}, 2000),
						),
					{
						loading: 'Loading...',
						success: (data) => data,
						error: 'Error',
					},
				),
		});

		await user.click(trigger);
		await waitFor(() => expect(getByText('Loading...')).toBeVisible());
		// The backing promise resolves at ~2000ms; poll for the swap rather than sleeping the exact
		// same duration (which races the resolve callback). The poll window must outlast the 2s
		// promise, so widen it past waitFor's 1s default.
		await waitFor(() => expect(queryByText('Loading...')).toBeNull(), { timeout: 3000 });
		await waitFor(() => expect(getByText('Loaded')).toBeVisible(), { timeout: 3000 });
	});

	it('should focus the toast when hotkey is pressed', async () => {
		const { user, trigger, getByText } = await setup({
			callback: (toast) => toast('Hello world', { duration: 5000 }),
		});

		await user.click(trigger);
		await waitFor(() => expect(getByText('Hello world')).toBeVisible());

		await user.keyboard('{Alt>}T{/Alt}');
		await waitFor(() => expect(document.activeElement).toBeInstanceOf(HTMLOListElement));
	});

	it('should not immediately close the toast when reset', async () => {
		const { user, trigger, getByText, queryByText } = await setup({
			callback: (toast) => {
				const id = toast('Loading', { duration: 4000 });

				setTimeout(() => {
					toast.success('Finished loading!', { id });
				}, 1000);
			},
		});

		await user.click(trigger);
		await waitFor(() => expect(getByText('Loading')).toBeVisible());
		await sleep(2050);
		await waitFor(() => expect(queryByText('Loading')).toBeNull());
		expect(getByText('Finished loading!')).toBeVisible();
		await sleep(1000);
		expect(getByText('Finished loading!')).toBeVisible();
	});

	it('should render toast with custom class', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) =>
				toast('Hello world', {
					classes: {
						toast: 'test-class',
					},
				}),
		});

		await user.click(trigger);
		const toast = container.querySelector('[data-sonner-toast]');
		expect(toast).not.toBeNull();
		expect(toast as Element).toHaveClass('test-class');
	});

	it('should render cancel button custom styles', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) =>
				toast('Hello world', {
					cancel: {
						label: 'Cancel',
					},
					cancelButtonStyle: 'background-color: rgb(254, 226, 226)',
				}),
		});

		await user.click(trigger);
		const cancelButton = container.querySelector('[data-cancel]');
		expect(cancelButton).not.toBeNull();
		expect(cancelButton as Element).toHaveStyle('background-color: rgb(254, 226, 226)');
	});

	it('should render action button custom styles', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) =>
				toast('Hello world', {
					action: {
						label: 'Do something',
						onClick: noop,
					},
					actionButtonStyle: 'background-color: rgb(219, 239, 255)',
				}),
		});

		await user.click(trigger);
		const actionButton = container.querySelector('[data-button]');
		expect(actionButton).not.toBeNull();
		expect(actionButton as Element).toHaveStyle('background-color: rgb(219, 239, 255)');
	});

	it('should reflect toaster dark theme correctly', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast('Hello world'),
			theme: 'dark',
		});

		await user.click(trigger);
		const toaster = container.querySelector('[data-sonner-toaster]');
		expect(toaster).not.toBeNull();
		expect(toaster as Element).toHaveAttribute('data-theme', 'dark');
	});

	it('should show close button correctly', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast('Hello world'),
			closeButton: true,
		});

		await user.click(trigger);
		const closeButton = container.querySelector('[data-close-button]');
		expect(closeButton).not.toBeNull();
	});

	it('should not show close button if the toast has closeButton false', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast('Hello world', { closeButton: false }),
			closeButton: true,
		});

		await user.click(trigger);
		const closeButton = container.querySelector('[data-close-button]');
		expect(closeButton).toBeNull();
	});

	it('should show close button if the toast has closeButton true', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast('Hello world', { closeButton: true }),
			closeButton: false,
		});

		await user.click(trigger);
		const closeButton = container.querySelector('[data-close-button]');
		expect(closeButton).not.toBeNull();
	});

	it('should render the custom icon when provided', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) => toast.success('Hello world'),
		});
		await user.click(trigger);
		const icon = container.querySelector('[data-icon]');
		expect(icon).not.toBeNull();
		expect(icon).toContainHTML(
			'<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-badge-check"><path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" /><path d="m9 12 2 2 4-4" /></svg>',
		);
	});

	it('should remove the theme preference listener from the media query list it was added to', async () => {
		const matchMedia = window.matchMedia.bind(window);
		const lists: MediaQueryList[] = [];
		const matchMediaSpy = vi.spyOn(window, 'matchMedia').mockImplementation((query: string) => {
			const list = matchMedia(query);
			vi.spyOn(list, 'addEventListener');
			vi.spyOn(list, 'removeEventListener');
			lists.push(list);
			return list;
		});

		const { fixture } = await setup({ callback: noop });
		await fixture.whenStable();
		fixture.destroy();
		matchMediaSpy.mockRestore();

		const observed = lists.filter((list) => vi.mocked(list.addEventListener).mock.calls.length > 0);
		expect(observed).toHaveLength(1);
		const [type, listener] = vi.mocked(observed[0].addEventListener).mock.calls[0];
		expect(observed[0].removeEventListener).toHaveBeenCalledWith(type, listener);
	});

	it('should render the custom action when provided', async () => {
		const { user, trigger, container } = await setup({
			callback: (toast) =>
				toast.success('Hello world', {
					action: {
						label: 'Action',
						onClick: () => {
							console.log('Action clicked');
						},
					},
				}),
		});
		await user.click(trigger);
		const action = container.querySelector<HTMLButtonElement>('[data-button]');
		expect(action).not.toBeNull();
		expect(action).toContainHTML('Action');
		expect(action?.getAttribute('data-toast-type')).toBe('success');
	});
});
