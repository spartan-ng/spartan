import { render, screen } from '@testing-library/angular';
import { HlmCarousel } from './hlm-carousel';
import { HlmCarouselContent } from './hlm-carousel-content';
import { HlmCarouselItem } from './hlm-carousel-item';
import { HlmCarouselNext } from './hlm-carousel-next';
import { HlmCarouselPrevious } from './hlm-carousel-previous';

const imports = [HlmCarousel, HlmCarouselContent, HlmCarouselItem, HlmCarouselNext, HlmCarouselPrevious];

describe('HlmCarousel previous and next buttons', () => {
	it('are type="button" so they do not submit an enclosing form', async () => {
		await render(
			`<form>
				<hlm-carousel>
					<hlm-carousel-content><hlm-carousel-item>1</hlm-carousel-item></hlm-carousel-content>
					<button hlm-carousel-previous></button>
					<button hlm-carousel-next></button>
				</hlm-carousel>
			</form>`,
			{ imports },
		);

		expect(screen.getByRole('button', { name: 'Previous slide' }).getAttribute('type')).toBe('button');
		expect(screen.getByRole('button', { name: 'Next slide' }).getAttribute('type')).toBe('button');
	});

	it('take a translated accessible name', async () => {
		await render(
			`<hlm-carousel>
				<hlm-carousel-content><hlm-carousel-item>1</hlm-carousel-item></hlm-carousel-content>
				<button hlm-carousel-previous label="Diapositive précédente"></button>
				<button hlm-carousel-next label="Diapositive suivante"></button>
			</hlm-carousel>`,
			{ imports },
		);

		expect(screen.getByRole('button', { name: 'Diapositive précédente' })).toBeTruthy();
		expect(screen.getByRole('button', { name: 'Diapositive suivante' })).toBeTruthy();
	});
});
