// A module, so that its top-level names do not share the global scope with the other specs.
export {};

type Box = { left: number; top: number; right: number; bottom: number };

const HANDLE = '[data-slot="dialog-header"]';

const paneBox = (): Cypress.Chainable<Box> =>
	cy.get('.cdk-overlay-pane').then(($pane) => {
		const { left, top, right, bottom } = $pane[0].getBoundingClientRect();
		return { left, top, right, bottom };
	});

/** Waits until the pane is at the expected place, through Cypress retries. */
const expectPane = (check: (box: Box, win: Window) => void) =>
	cy.window().then((win) =>
		cy.get('.cdk-overlay-pane').should(($pane) => {
			const { left, top, right, bottom } = $pane[0].getBoundingClientRect();
			check({ left, top, right, bottom }, win);
		}),
	);

const insideViewport = (box: Box, win: Window) => {
	expect(box.left).to.be.at.least(-0.5);
	expect(box.top).to.be.at.least(-0.5);
	expect(box.right).to.be.at.most(win.innerWidth + 0.5);
	expect(box.bottom).to.be.at.most(win.innerHeight + 0.5);
};

/** Drags the handle by (dx, dy) with real pointer events; the pointer stays inside the window. */
const dragHandle = (dx: number, dy: number) => {
	cy.window().then((win) => {
		cy.get(HANDLE).then(($handle) => {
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

/** The move button's description: the element its aria-describedby names holds the keys it handles. */
const expectMoveDescription = () =>
	cy
		.findByRole('button', { name: 'Move' })
		.invoke('attr', 'aria-describedby')
		.then((id) => {
			expect(id, 'aria-describedby').to.be.a('string').and.not.be.empty;
			cy.document().then((doc) =>
				expect(doc.getElementById(id as string)?.textContent?.trim(), 'description').to.equal(
					'Use the arrow keys to move the dialog. Home centres it.',
				),
			);
		});

/** Presses on the handle, moves the pointer by 1 and then 2 pixels (below the drag threshold) and releases it. */
const pressWithJitter = () => {
	cy.get(HANDLE).then(($handle) => {
		const rect = $handle[0].getBoundingClientRect();
		const x = Math.round(rect.left + 20);
		const y = Math.round(rect.top + 10);
		cy.get('body').realMouseDown({ x, y, position: 'topLeft' });
		cy.get('body').realMouseMove(x + 1, y, { position: 'topLeft' });
		cy.get('body').realMouseMove(x + 2, y, { position: 'topLeft' });
		cy.get('body').realMouseUp({ x: x + 2, y, position: 'topLeft' });
	});
};

/** Opens the dialog and yields the centred pane once it stands still (after the open animation). */
const openCentred = (): Cypress.Chainable<Box> => {
	cy.findByText(/edit profile/i).click();
	cy.findByRole('dialog').should('be.visible');
	cy.get('hlm-dialog-content').should('have.attr', 'data-state', 'open');
	let last = '';
	cy.get('.cdk-overlay-pane').should(($pane) => {
		const now = JSON.stringify($pane[0].getBoundingClientRect());
		const stable = now === last;
		last = now;
		expect(stable, 'pane stands still').to.equal(true);
	});
	return paneBox();
};

describe('dialog--draggable', () => {
	beforeEach(() => {
		cy.viewport(1280, 800);
		cy.visit('/iframe.html?id=dialog--draggable');
	});

	it('moves by its header, stays in the viewport, recentres on a double click and still closes on Escape', () => {
		openCentred().then((centred) => {
			dragHandle(-200, -120);
			expectPane((moved, win) => {
				expect(moved.left - centred.left).to.be.closeTo(-200, 1);
				expect(moved.top - centred.top).to.be.closeTo(-120, 1);
				insideViewport(moved, win);
			});

			dragHandle(-3000, -3000);
			expectPane((cornered) => {
				expect(cornered.left).to.be.closeTo(0, 1);
				expect(cornered.top).to.be.closeTo(0, 1);
			});

			cy.get(HANDLE).dblclick();
			expectPane((recentred) => {
				expect(recentred.left).to.be.closeTo(centred.left, 1);
				expect(recentred.top).to.be.closeTo(centred.top, 1);
			});
		});

		cy.realPress('Escape');
		cy.findByRole('dialog').should('not.exist');
	});

	it('keeps a click on the header a click, also with a jitter below the drag threshold, and the focus on the first field', () => {
		let clicks = 0;
		openCentred().then((before) => {
			cy.focused().should('have.attr', 'id', 'name');
			cy.get(HANDLE).then(($handle) => $handle[0].addEventListener('click', () => clicks++));
			pressWithJitter();
			cy.wrap(null).should(() => expect(clicks, 'clicks on the header').to.equal(1));
			paneBox().then((after) => {
				expect(after.left).to.equal(before.left);
				expect(after.top).to.equal(before.top);
			});
		});
		cy.focused().should('have.attr', 'id', 'name');
	});

	it('moves back into the viewport when the window shrinks', () => {
		openCentred().then((centred) => {
			dragHandle(500, 250);
			expectPane((moved) => {
				expect(moved.left - centred.left).to.be.greaterThan(100);
				expect(moved.right).to.be.greaterThan(700);
			});
		});
		cy.viewport(700, 500);
		// Not every browser Cypress drives fires resize in the page when the viewport changes.
		cy.window().then((win) => win.dispatchEvent(new Event('resize')));
		expectPane(insideViewport);
	});

	it('moves with the arrow keys on the move button, centres with Home and still closes on Escape', () => {
		openCentred().then((centred) => {
			cy.focused().should('have.attr', 'id', 'name');
			expectMoveDescription();
			cy.findByRole('button', { name: 'Move' }).focus();
			cy.realPress('ArrowRight');
			cy.realPress('ArrowRight');
			cy.realPress(['Shift', 'ArrowDown']);
			expectPane((moved) => {
				expect(moved.left - centred.left).to.be.closeTo(20, 1);
				expect(moved.top - centred.top).to.be.closeTo(50, 1);
			});
			cy.realPress('Home');
			expectPane((recentred) => {
				expect(recentred.left).to.be.closeTo(centred.left, 1);
				expect(recentred.top).to.be.closeTo(centred.top, 1);
			});
		});
		cy.focused().should('have.text', 'Move');
		cy.realPress('Escape');
		cy.findByRole('dialog').should('not.exist');
	});
});

describe('dialog--draggable-dynamic-component', () => {
	beforeEach(() => {
		cy.viewport(1280, 800);
		cy.visit('/iframe.html?id=dialog--draggable-dynamic-component');
	});

	it('moves a dialog opened through the service by its header and with the keys, and still closes on Escape', () => {
		openCentred().then((centred) => {
			cy.focused()
				.should('have.attr', 'id')
				.and('match', /^draggable-dynamic-name-/);
			dragHandle(-200, -120);
			expectPane((moved) => {
				expect(moved.left - centred.left).to.be.closeTo(-200, 1);
				expect(moved.top - centred.top).to.be.closeTo(-120, 1);
			});

			expectMoveDescription();
			cy.findByRole('button', { name: 'Move' }).focus();
			cy.realPress('Home');
			expectPane((recentred) => {
				expect(recentred.left).to.be.closeTo(centred.left, 1);
				expect(recentred.top).to.be.closeTo(centred.top, 1);
			});
			cy.realPress('ArrowRight');
			expectPane((moved) => expect(moved.left - centred.left).to.be.closeTo(10, 1));
		});
		cy.realPress('Escape');
		cy.findByRole('dialog').should('not.exist');
	});
});
