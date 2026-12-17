describe('label', () => {
	describe('default', () => {
		beforeEach(() => {
			cy.visit('/iframe.html?id=carousel--default');
			cy.injectAxe();
		});

		it('should have correct aria attributes on the root element', () => {
			cy.get('hlm-carousel').as('carousel');
			cy.get('@carousel').should('have.attr', 'role', 'region');
			cy.get('@carousel').should('have.attr', 'aria-roledescription', 'carousel');
		});

		it('should have correct aria attributes on the item elements', () => {
			cy.get('hlm-carousel-item').as('carouselItem');
			cy.get('@carouselItem').should('have.attr', 'role', 'group');
			cy.get('@carouselItem').should('have.attr', 'aria-roledescription', 'slide');
		});

		it('should keep the previous and next buttons in place while they are pressed', () => {
			const pressAndMeasure = (selector: string) => {
				cy.get(selector).then(($button) => {
					$button[0].style.transition = 'none';
					const restingTop = $button[0].getBoundingClientRect().top;
					cy.wrap($button).realMouseDown();
					cy.wrap($button).then(($pressed) => {
						expect($pressed[0].matches(':active')).to.equal(true);
						expect(Math.abs($pressed[0].getBoundingClientRect().top - restingTop)).to.be.at.most(1);
					});
					cy.wrap($button).realMouseUp();
				});
			};

			pressAndMeasure('[data-slot="carousel-next"]');
			cy.get('[data-slot="carousel-previous"]').should('not.be.disabled');
			pressAndMeasure('[data-slot="carousel-previous"]');
		});
	});
});
