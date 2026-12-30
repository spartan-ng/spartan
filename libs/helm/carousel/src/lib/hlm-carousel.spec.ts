import { BidiModule, type Direction, Directionality } from '@angular/cdk/bidi';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { render } from '@testing-library/angular';
import type { EmblaOptionsType } from 'embla-carousel';
import { HlmCarousel } from './hlm-carousel';
import { HlmCarouselContent } from './hlm-carousel-content';
import { HlmCarouselItem } from './hlm-carousel-item';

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

describe('HlmCarousel arrow keys', () => {
	const setup = async (
		dir: Direction,
		orientation: 'horizontal' | 'vertical' = 'horizontal',
		options: Omit<EmblaOptionsType, 'axis'> = {},
		flexDirection = orientation === 'vertical' ? 'column' : 'row',
	) => {
		const { fixture } = await render(
			`
			<div [dir]="dir" style="width: 200px">
				<hlm-carousel [orientation]="orientation" [options]="options">
					<hlm-carousel-content [style]="contentStyle">
						<hlm-carousel-item style="flex: 0 0 100%">1</hlm-carousel-item>
						<hlm-carousel-item style="flex: 0 0 100%">2</hlm-carousel-item>
						<hlm-carousel-item style="flex: 0 0 100%">3</hlm-carousel-item>
					</hlm-carousel-content>
				</hlm-carousel>
			</div>
			`,
			{
				imports: [BidiModule, HlmCarousel, HlmCarouselContent, HlmCarouselItem],
				componentProperties: {
					dir,
					orientation,
					options,
					contentStyle: `display: flex; height: 100px; flex-direction: ${flexDirection}`,
				},
			},
		);
		const carousel = fixture.debugElement.query(By.directive(HlmCarousel));
		await vi.waitFor(() => expect(carousel.componentInstance.slideCount()).toBe(3));

		const press = (key: string) =>
			carousel.nativeElement.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
		// Read the slide from Embla: the wrapper throttles its events, so `currentSlide` can miss a quick second press.
		const embla = carousel.componentInstance._emblaCarousel().emblaApi;
		return { press, currentSlide: () => embla.selectedScrollSnap() };
	};

	it('moves to the next slide with ArrowRight in LTR', async () => {
		const { press, currentSlide } = await setup('ltr');

		press('ArrowRight');
		expect(currentSlide()).toBe(1);

		press('ArrowLeft');
		expect(currentSlide()).toBe(0);
	});

	it('moves to the next slide with ArrowLeft in RTL', async () => {
		const { press, currentSlide } = await setup('rtl');

		press('ArrowLeft');
		expect(currentSlide()).toBe(1);

		press('ArrowRight');
		expect(currentSlide()).toBe(0);
	});

	it('follows an explicit rtl direction in options on an LTR page', async () => {
		const { press, currentSlide } = await setup('ltr', 'horizontal', { direction: 'rtl' });

		press('ArrowLeft');
		expect(currentSlide()).toBe(1);
	});

	it('follows an explicit ltr direction in options on an RTL page', async () => {
		const { press, currentSlide } = await setup('rtl', 'horizontal', { direction: 'ltr' });

		press('ArrowRight');
		expect(currentSlide()).toBe(1);
	});

	it('follows the direction of a matching breakpoint', async () => {
		vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
		try {
			const { press, currentSlide } = await setup('rtl', 'horizontal', {
				breakpoints: { '(min-width: 1px)': { direction: 'ltr' } },
			});

			press('ArrowRight');
			expect(currentSlide()).toBe(1);
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it('follows the axis of a matching breakpoint', async () => {
		vi.stubGlobal('matchMedia', () => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() }));
		try {
			const options = { breakpoints: { '(min-width: 1px)': { axis: 'y' as const } } };
			const { press, currentSlide } = await setup('rtl', 'horizontal', options, 'column');

			press('ArrowRight');
			expect(currentSlide()).toBe(1);
		} finally {
			vi.unstubAllGlobals();
		}
	});

	it('does not mirror the keys of a vertical carousel in RTL', async () => {
		const { press, currentSlide } = await setup('rtl', 'vertical');

		press('ArrowRight');
		expect(currentSlide()).toBe(1);
	});
});
