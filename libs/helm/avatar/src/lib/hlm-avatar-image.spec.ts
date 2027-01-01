import { IMAGE_LOADER, NgOptimizedImage } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { HlmAvatar } from './hlm-avatar';
import { HlmAvatarFallback } from './hlm-avatar-fallback';
import { HlmAvatarImage } from './hlm-avatar-image';

@Component({
	selector: 'hlm-mock',
	imports: [HlmAvatar, HlmAvatarImage],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-avatar>
			<img hlmAvatarImage alt="Avatar image" [class]="userCls" />
		</hlm-avatar>
	`,
})
class HlmMock {
	public userCls = '';
}

describe('HlmAvatarImageDirective', () => {
	let component: HlmMock;
	let fixture: ComponentFixture<HlmMock>;

	beforeEach(() => {
		fixture = TestBed.createComponent(HlmMock);
		component = fixture.componentInstance;
	});

	it('should compile', () => {
		expect(component).toBeTruthy();
	});

	it('should add the default classes if no inputs are provided', () => {
		fixture.detectChanges();
		expect(fixture.nativeElement.querySelector('img').className).toBe(
			'spartan-avatar-image absolute inset-0 aspect-square size-full object-cover',
		);
	});

	it('should add any user defined classes', async () => {
		component.userCls = 'test-class';
		fixture.detectChanges();

		// fallback uses Promise.resolve().then() so we need to wait for the next tick
		setTimeout(() => {
			expect(fixture.nativeElement.querySelector('img').className).toContain('test-class');
		});
	});
});

@Component({
	selector: 'hlm-optimized-avatar',
	imports: [HlmAvatar, HlmAvatarImage, HlmAvatarFallback, NgOptimizedImage],
	providers: [
		{
			provide: IMAGE_LOADER,
			useValue: () =>
				'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32"><rect width="32" height="32"/></svg>',
		},
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-avatar>
			<img hlmAvatarImage ngSrc="avatar.svg" width="32" height="32" alt="Avatar" loading="eager" />
			<span hlmAvatarFallback>AB</span>
		</hlm-avatar>
	`,
})
class OptimizedAvatar {}

it('keeps an optimized image with explicit dimensions out of the fallback flex layout', async () => {
	const fixture = TestBed.createComponent(OptimizedAvatar);
	// The browser test runner does not load Tailwind.
	const styles = document.createElement('style');
	styles.textContent = `
		hlm-avatar { display: flex; width: 32px; height: 32px; }
		[hlmAvatarFallback] { min-width: 32px; }
		.size-full { width: 100%; height: 100%; }
		.absolute { position: absolute; }
	`;
	fixture.nativeElement.append(styles);
	fixture.detectChanges();
	const image: HTMLImageElement = fixture.nativeElement.querySelector('img');
	await vi.waitFor(() => {
		fixture.detectChanges();
		expect(image.parentElement?.dataset['status']).toBe('loaded');
	});

	expect(image.offsetWidth).toBe(32);
	expect(getComputedStyle(image).position).toBe('absolute');
});
