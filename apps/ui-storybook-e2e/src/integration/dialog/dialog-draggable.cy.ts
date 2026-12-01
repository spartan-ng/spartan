type Box = { left: number; top: number; right: number; bottom: number };

const paneBox = (): Cypress.Chainable<Box> =>
	cy.get('.cdk-overlay-pane').then(($pane) => {
		const { left, top, right, bottom } = $pane[0].getBoundingClientRect();
		return { left, top, right, bottom };
	});

const expectInsideViewport = (box: Box) => {
	cy.window().then((win) => {
		expect(box.left).to.be.at.least(-0.5);
		expect(box.top).to.be.at.least(-0.5);
		expect(box.right).to.be.at.most(win.innerWidth + 0.5);
		expect(box.bottom).to.be.at.most(win.innerHeight + 0.5);
	});
};

/**
 * Drags the handle by (dx, dy) with real pointer events, in steps like a hand would. The pointer
 * itself stays inside the window, as a real one does.
 */
const dragHandle = (dx: number, dy: number) => {
	cy.window().then((win) => {
		cy.get('[data-slot="dialog-drag-handle"]').then(($handle) => {
			const rect = $handle[0].getBoundingClientRect();
			const x = Math.round(rect.left + 20);
			const y = Math.round(rect.top + 10);
			const toX = Math.min(Math.max(x + dx, 1), win.innerWidth - 1);
			const toY = Math.min(Math.max(y + dy, 1), win.innerHeight - 1);
			cy.get('body').realMouseDown({ x, y, position: 'topLeft' });
			for (let step = 1; step <= 5; step++) {
				cy.get('body').realMouseMove(Math.round(x + ((toX - x) * step) / 5), Math.round(y + ((toY - y) * step) / 5), {
					position: 'topLeft',
				});
			}
			cy.get('body').realMouseUp({ x: toX, y: toY, position: 'topLeft' });
		});
	});
};

describe('dialog--draggable', () => {
	beforeEach(() => {
		cy.viewport(1280, 800);
		cy.visit('/iframe.html?id=dialog--draggable');
		cy.findByText(/edit profile/i).click();
		cy.findByRole('dialog').should('be.visible');
		// Let the open animation finish before measuring.
		cy.get('hlm-dialog-content').should('have.attr', 'data-state', 'open');
		cy.wait(300);
	});

	it('moves by its header, stays in the viewport, recentres on a double click and still closes on Escape', () => {
		paneBox().then((centred) => {
			dragHandle(-200, -120);
			paneBox().then((moved) => {
				expect(moved.left - centred.left).to.be.closeTo(-200, 1);
				expect(moved.top - centred.top).to.be.closeTo(-120, 1);
				expectInsideViewport(moved);
			});

			dragHandle(-3000, -3000);
			paneBox().then((cornered) => {
				expect(cornered.left).to.be.closeTo(0, 1);
				expect(cornered.top).to.be.closeTo(0, 1);
				expectInsideViewport(cornered);
			});
			// Taken after the real pointer moves: a screenshot rescales the runner, which shifts them.
			cy.screenshot('dialog-draggable-moved-to-corner', { capture: 'viewport' });

			cy.get('[data-slot="dialog-drag-handle"]').dblclick();
			paneBox().then((recentred) => {
				expect(recentred.left).to.be.closeTo(centred.left, 1);
				expect(recentred.top).to.be.closeTo(centred.top, 1);
			});
		});

		cy.realPress('Escape');
		cy.findByRole('dialog').should('not.exist');
	});

	it('keeps a click on the header a click and the focus on the first field', () => {
		cy.focused().should('have.attr', 'id', 'name');
		paneBox().then((before) => {
			cy.get('[data-slot="dialog-drag-handle"]').realClick({ position: 'topLeft', x: 20, y: 10 });
			paneBox().then((after) => expect(after.left).to.equal(before.left));
		});
		cy.focused().should('have.attr', 'id', 'name');
	});

	it('stays in the viewport when the window shrinks', () => {
		dragHandle(500, 250);
		cy.viewport(700, 500);
		cy.wait(300);
		paneBox().then((box) => expectInsideViewport(box));
		cy.screenshot('dialog-draggable-after-resize', { capture: 'viewport' });
	});

	it('moves with the arrow keys on the move button, centres with Home and still closes on Escape', () => {
		cy.focused().should('have.attr', 'id', 'name');
		paneBox().then((centred) => {
			cy.get('[data-slot="dialog-move"]').should('have.attr', 'aria-describedby').and('not.be.empty');
			cy.get('[data-slot="dialog-move"]').focus();
			cy.realPress('ArrowRight');
			cy.realPress('ArrowRight');
			cy.realPress(['Shift', 'ArrowDown']);
			paneBox().then((moved) => {
				expect(moved.left - centred.left).to.be.closeTo(20, 1);
				expect(moved.top - centred.top).to.be.closeTo(50, 1);
			});
			cy.realPress('Home');
			paneBox().then((recentred) => {
				expect(recentred.left).to.be.closeTo(centred.left, 1);
				expect(recentred.top).to.be.closeTo(centred.top, 1);
			});
		});
		cy.focused().should('have.attr', 'data-slot', 'dialog-move');
		cy.realPress('Escape');
		cy.findByRole('dialog').should('not.exist');
	});
});
