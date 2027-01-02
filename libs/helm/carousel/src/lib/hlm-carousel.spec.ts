import { Directionality } from '@angular/cdk/bidi';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import { HlmCarousel } from './hlm-carousel';
import { HlmCarouselContent } from './hlm-carousel-content';
import { HlmCarouselNext } from './hlm-carousel-next';
import { HlmCarouselPrevious } from './hlm-carousel-previous';

describe('HlmCarousel RTL direction', () => {
	const setup = async () => {
		const view = await render(`<hlm-carousel><hlm-carousel-content /></hlm-carousel>`, {
			imports: [HlmCarousel, HlmCarouselContent],
		});
		view.detectChanges();
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const carousel = view.fixture.debugElement.query(By.directive(HlmCarousel)).componentInstance as any;
		return { ...view, carousel };
	};

	it('defaults embla direction to ltr', async () => {
		const { carousel } = await setup();
		expect(carousel._emblaOptions().direction).toBe('ltr');
	});

	it('follows the ambient layout direction (rtl) so the carousel scrolls right-to-left', async () => {
		const { carousel, detectChanges } = await setup();

		TestBed.inject(Directionality).valueSignal.set('rtl');
		detectChanges();

		expect(carousel._emblaOptions().direction).toBe('rtl');
	});
});

describe('HlmCarousel previous and next buttons', () => {
	const setup = async () => {
		const view = await render(
			`<hlm-carousel>
				<hlm-carousel-content />
				<button hlm-carousel-previous></button>
				<button hlm-carousel-next></button>
			</hlm-carousel>`,
			{ imports: [HlmCarousel, HlmCarouselContent, HlmCarouselPrevious, HlmCarouselNext] },
		);
		view.detectChanges();
		// eslint-disable-next-line @typescript-eslint/no-explicit-any
		const carousel = view.fixture.debugElement.query(By.directive(HlmCarousel)).componentInstance as any;
		const previous = view.container.querySelector('[data-slot="carousel-previous"]') as HTMLButtonElement;
		const next = view.container.querySelector('[data-slot="carousel-next"]') as HTMLButtonElement;
		return { ...view, carousel, previous, next };
	};

	it('marks a button as data-disabled when the carousel cannot scroll that way', async () => {
		const { previous, next } = await setup();

		expect(previous.disabled).toBe(true);
		expect(previous.hasAttribute('data-disabled')).toBe(true);
		expect(next.disabled).toBe(true);
		expect(next.hasAttribute('data-disabled')).toBe(true);
	});

	it('removes data-disabled once the carousel can scroll that way', async () => {
		const { carousel, detectChanges, previous, next } = await setup();

		carousel._canScrollNext.set(true);
		detectChanges();

		expect(next.disabled).toBe(false);
		expect(next.hasAttribute('data-disabled')).toBe(false);
		expect(previous.hasAttribute('data-disabled')).toBe(true);
	});
});
