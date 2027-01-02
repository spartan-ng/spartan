/**
 * e2e coverage for the color picker: the popover with its swatches, the handles of the area and of
 * the hue by mouse and by keyboard, the typed code, the clear button, a form and accessibility.
 */

const trigger = () => cy.get('hlm-color-picker-trigger button');
const dialog = () => cy.get('[role="dialog"]');
const swatch = (name: string) => cy.get(`[role="radio"][aria-label^="${name}"]`);
const area = () => cy.get('hlm-color-area');
const saturation = () => cy.get('input[aria-label="Saturation"]');
const brightness = () => cy.get('input[aria-label="Brightness"]');
const hueThumb = () => cy.get('hlm-color-hue [role="slider"]');
const code = () => cy.get('hlm-color-code input');

/** Opens the picker and waits for its opening animation: the geometry and the contrast before are others. */
const openPicker = () => {
	trigger().click();
	dialog()
		.should('be.visible')
		.then(([element]) => {
			const animations = element.getAnimations({ subtree: true });
			return cy.wrap(Promise.all(animations.map((animation) => animation.finished)), { log: false });
		});
};

/** The value of a handle within what a pixel of a drag is worth: less than a percent, or two degrees. */
const near =
	(value: number, by = 1) =>
	(handle: JQuery<HTMLElement>) =>
		expect(Number(handle.val() || handle.attr('aria-valuenow'))).to.be.closeTo(value, by);

type Point = { clientX: number; clientY: number };

/** Presses at the first point, moves to the others, checking after each step, and lets go at the last. */
const drag = (element: () => Cypress.Chainable<JQuery<HTMLElement>>, steps: { to: Point; then: () => void }[]) => {
	steps.forEach(({ to, then }, index) => {
		element().trigger(index === 0 ? 'pointerdown' : 'pointermove', { pointerId: 1, button: 0, ...to });
		then();
	});
	const last = { pointerId: 1, ...steps[steps.length - 1].to };
	element().trigger('pointerup', last);
	// The browser tells it after a real `pointerup`, but not after a synthetic one.
	element().trigger('lostpointercapture', last);
};

const checkA11y = () =>
	cy.checkA11y(undefined, {
		rules: {
			// The page is a story and its overlay, without the landmarks and the heading of an app.
			'page-has-heading-one': { enabled: false },
			'landmark-one-main': { enabled: false },
			region: { enabled: false },
		},
	});

describe('color picker', () => {
	describe('default', () => {
		beforeEach(() => {
			cy.visit('/iframe.html?id=color-picker--default');
			cy.injectAxe();
			trigger().should('contain.text', '#1A7F37');
		});

		it('passes accessibility checks while closed and while open', () => {
			checkA11y();
			openPicker();
			checkA11y();
		});

		it('opens and takes the color of a swatch', () => {
			openPicker();
			swatch('Green').should('have.attr', 'aria-checked', 'true');
			swatch('Blue').click();
			swatch('Blue').should('have.attr', 'aria-checked', 'true');
			swatch('Green').should('have.attr', 'aria-checked', 'false');
			trigger().should('contain.text', '#0969DA');
			dialog().should('be.visible');
		});

		it('moves through the swatches with the arrow keys', () => {
			openPicker();
			swatch('Green').focus();
			cy.realPress('ArrowRight');
			swatch('Blue').should('have.focus').and('have.attr', 'aria-checked', 'true');
			trigger().should('contain.text', '#0969DA');
		});

		it('drags the handle of the area until it is let go', () => {
			openPicker();
			area().then(([element]) => {
				const { left, top, width, height } = element.getBoundingClientRect();
				const at = (across: number, down: number): Point => ({
					clientX: left + width * across,
					clientY: top + height * down,
				});

				drag(area, [
					{
						to: at(0.25, 0.25),
						then: () => {
							saturation().should(near(25)).and('have.focus');
							brightness().should(near(75));
						},
					},
					{
						to: at(0.5, 0.5),
						then: () => {
							saturation().should(near(50));
							brightness().should(near(50));
						},
					},
					// Past the corner the handle stays at it.
					{ to: at(1.1, -0.1), then: () => trigger().should('contain.text', '#00FF49') },
				]);

				// A move after it changes nothing: the key goes on from the corner.
				area().trigger('pointermove', { pointerId: 1, ...at(0.25, 0.25) });
				cy.realPress('ArrowLeft');
				saturation().should('have.value', '99');
				brightness().should('have.value', '100');
			});
		});

		it('drags the handle of the hue and keeps the saturation and the brightness', () => {
			openPicker();
			hueThumb().should('have.attr', 'aria-valuenow', '137');
			cy.get('hlm-color-hue').then(([element]) => {
				const { left, top, width, height } = element.getBoundingClientRect();
				const at = (across: number): Point => ({ clientX: left + width * across, clientY: top + height / 2 });

				drag(hueThumb, [
					{ to: at(137 / 360), then: () => hueThumb().should('have.focus') },
					{ to: at(0.5), then: () => hueThumb().should(near(180, 2)) },
					// Past the edge the handle stays at it.
					{ to: at(-0.1), then: () => trigger().should('contain.text', '#7F1A1A') },
				]);
			});
		});

		it('moves the handle of the area by keyboard', () => {
			openPicker();
			saturation().should('have.value', '80').focus();
			cy.realPress('ArrowRight');
			saturation().should('have.value', '81');
			cy.realPress(['Shift', 'ArrowLeft']);
			saturation().should('have.value', '71');
			cy.realPress('End');
			saturation().should('have.value', '100');

			brightness().should('have.value', '50');
			cy.realPress('ArrowUp');
			brightness().should('have.value', '51').and('have.focus');
			cy.realPress('Home');
			brightness().should('have.value', '0');
			trigger().should('contain.text', '#000000');
		});

		it('moves the handle of the hue by keyboard', () => {
			openPicker();
			hueThumb().focus();
			cy.realPress('ArrowRight');
			hueThumb().should('have.attr', 'aria-valuenow', '138');
			cy.realPress(['Shift', 'ArrowRight']);
			hueThumb().should('have.attr', 'aria-valuenow', '148');
			cy.realPress('Home');
			hueThumb().should('have.attr', 'aria-valuenow', '0');
			trigger().should('contain.text', '#7F1A1A');
		});

		it('takes a typed code with Enter', () => {
			openPicker();
			code().clear();
			code().type('#abc');
			trigger().should('contain.text', '#1A7F37');
			code().type('{enter}');
			trigger().should('contain.text', '#AABBCC');
			code().should('have.value', '#AABBCC').and('not.have.attr', 'aria-invalid');
			dialog().should('be.visible');
		});

		it('marks a text that is no color and keeps the color', () => {
			openPicker();
			code().clear();
			code().type('green{enter}');
			code().should('have.value', 'green').and('have.attr', 'aria-invalid', 'true');
			cy.contains('Enter a code, e.g. #1A7F37.').should('be.visible');
			trigger().should('contain.text', '#1A7F37');

			code().clear();
			code().type('#0969da{enter}');
			code().should('not.have.attr', 'aria-invalid');
			cy.contains('Enter a code, e.g. #1A7F37.').should('not.exist');
			trigger().should('contain.text', '#0969DA');
		});

		it('takes the former color back with Escape', () => {
			openPicker();
			swatch('Blue').click();
			trigger().should('contain.text', '#0969DA');
			cy.realPress('Escape');
			dialog().should('not.exist');
			trigger().should('contain.text', '#1A7F37').and('have.focus');
		});

		it('takes no color with the clear button', () => {
			openPicker();
			cy.get('button[hlmColorClear]').click();
			trigger().should('contain.text', 'No color');
			code().should('have.value', '');
		});
	});

	describe('swatches', () => {
		it('closes with a click on a swatch, but not with an arrow key', () => {
			cy.visit('/iframe.html?id=color-picker--swatches');
			openPicker();
			swatch('Red').focus();
			cy.realPress('ArrowRight');
			trigger().should('contain.text', '#BF8700');
			dialog().should('be.visible');
			swatch('Blue').click();
			dialog().should('not.exist');
			trigger().should('contain.text', '#0969DA');
		});
	});

	describe('form', () => {
		it('shows the error of an empty control until a color is chosen', () => {
			const error = () => cy.contains('Choose a color before continuing.');

			cy.visit('/iframe.html?id=color-picker--validation');
			trigger().should('contain.text', 'No color').and('not.have.attr', 'aria-invalid');
			error().should('not.exist');

			cy.contains('button', 'Validate').click();
			error().should('be.visible');
			trigger().should('have.attr', 'aria-invalid', 'true');

			openPicker();
			code().type('#1a7f37{enter}');
			trigger().should('contain.text', '#1A7F37').and('not.have.attr', 'aria-invalid');
			error().should('not.exist');
		});
	});
});
