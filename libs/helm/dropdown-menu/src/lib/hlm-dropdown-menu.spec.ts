import { Directionality } from '@angular/cdk/bidi';
import { DOWN_ARROW, ENTER, ESCAPE, RIGHT_ARROW } from '@angular/cdk/keycodes';
import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import type { MenuSide } from '@spartan-ng/brain/core';
import { fireEvent, render, screen } from '@testing-library/angular';
import { userEvent } from '@vitest/browser/context';
import { HlmDropdownMenu } from './hlm-dropdown-menu';
import { HlmDropdownMenuItem } from './hlm-dropdown-menu-item';
import { HlmDropdownMenuSubTrigger } from './hlm-dropdown-menu-sub-trigger';
import { HlmDropdownMenuTrigger } from './hlm-dropdown-menu-trigger';

// CDK sets transform-origin async on attach and the content reads it one tick later.
const flush = async () => {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => setTimeout(resolve, 0));
};

@Component({
	selector: 'hlm-dropdown-menu-host',
	imports: [HlmDropdownMenuTrigger, HlmDropdownMenu, HlmDropdownMenuItem],
	providers: [Directionality],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button [hlmDropdownMenuTrigger]="menu" [side]="side()">Open</button>
		<ng-template #menu>
			<hlm-dropdown-menu>
				<button hlmDropdownMenuItem>Item</button>
			</hlm-dropdown-menu>
		</ng-template>
	`,
})
class DropdownMenuHost {
	public readonly side = input<MenuSide>('bottom');
}

@Component({
	selector: 'hlm-dropdown-menu-dynamic-host',
	imports: [HlmDropdownMenuTrigger, HlmDropdownMenu, HlmDropdownMenuItem],
	providers: [Directionality],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button style="margin-top: 300px" [hlmDropdownMenuTrigger]="menu" [side]="side()">Open</button>
		<ng-template #menu>
			<hlm-dropdown-menu>
				<button hlmDropdownMenuItem>Item</button>
			</hlm-dropdown-menu>
		</ng-template>
	`,
})
class DropdownMenuDynamicHost {
	public readonly side = signal<MenuSide>('bottom');
}

describe('HlmDropdownMenu data-side', () => {
	const open = async (side: MenuSide) => {
		await render(DropdownMenuHost, { componentInputs: { side } });
		screen.getByText('Open').click();
		await flush();
		return document.querySelector('[data-slot="dropdown-menu"]');
	};

	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('derives a vertical data-side for a vertically placed menu', async () => {
		const content = await open('bottom');
		expect(content).toBeTruthy();
		expect(['top', 'bottom']).toContain(content?.getAttribute('data-side'));
	});

	// Proves the configured side reaches the portaled content through DI: a horizontal placement must
	// produce a horizontal data-side. If the MENU_SIDE wiring broke, the content would fall back to the
	// vertical default and this would read 'top'/'bottom' instead.
	it('derives a horizontal data-side from the trigger side', async () => {
		const content = await open('right');
		expect(content).toBeTruthy();
		expect(['left', 'right']).toContain(content?.getAttribute('data-side'));
	});
});

describe('HlmDropdownMenu dynamic side', () => {
	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	// CDK reuses a single overlay across opens and only reads `menuPosition` when it creates the position
	// strategy (or on ngOnChanges), so a change to `side` after the first open must refresh the existing
	// overlay - otherwise the menu keeps the position from its first open.
	it('repositions a reused overlay when side changes between opens', async () => {
		const { fixture } = await render(DropdownMenuDynamicHost);
		const trigger = screen.getByText('Open');

		trigger.click();
		await flush();
		const firstContent = document.querySelector('[data-slot="dropdown-menu"]') as HTMLElement;
		expect(firstContent.style.transformOrigin).toContain('top');
		expect(firstContent.getAttribute('data-side')).toBe('bottom');

		trigger.click();
		await flush();

		fixture.componentInstance.side.set('top');
		fixture.detectChanges();
		await flush();

		trigger.click();
		await flush();
		const secondContent = document.querySelector('[data-slot="dropdown-menu"]') as HTMLElement;
		expect(secondContent.style.transformOrigin).toContain('bottom');
		expect(secondContent.getAttribute('data-side')).toBe('top');
	});
});

@Component({
	imports: [HlmDropdownMenuTrigger, HlmDropdownMenu, HlmDropdownMenuItem],
	providers: [Directionality],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button [hlmDropdownMenuTrigger]="menu">Open</button>
		<ng-template #menu>
			<form hlmDropdownMenu (submit)="submit(); $event.preventDefault()">
				<button type="submit" hlmDropdownMenuItem disabled (click)="action()" (triggered)="action()">
					<span>Move up</span>
				</button>
				<button type="button" hlmDropdownMenuItem (triggered)="action()">Move down</button>
				<button type="submit">Submit</button>
			</form>
		</ng-template>
	`,
})
class DisabledItemHost {
	public readonly action = vi.fn();
	public readonly submit = vi.fn();
}

it.each(['click', 'Enter'])('navigates past a disabled first item after opening with %s', async (method) => {
	const { fixture } = await render(DisabledItemHost);
	const trigger = screen.getByText('Open');
	if (method === 'click') {
		trigger.click();
	} else {
		trigger.focus();
		fireEvent.keyDown(trigger, { key: 'Enter', keyCode: ENTER });
	}

	const [first, second] = await screen.findAllByRole('menuitem');
	expect(document.activeElement).toBe(first);
	expect(first.getAttribute('aria-disabled')).toBe('true');
	screen.getByText('Move up').click();
	expect(fixture.componentInstance.action).not.toHaveBeenCalled();
	expect(fixture.componentInstance.submit).not.toHaveBeenCalled();

	fireEvent.keyDown(first, { key: 'ArrowDown', keyCode: DOWN_ARROW });
	expect(document.activeElement).toBe(second);
	second.click();
	expect(fixture.componentInstance.action).toHaveBeenCalledTimes(1);
});

it.each(['Enter', 'Space'])('blocks a disabled submit item on %s', async (key) => {
	const { fixture } = await render(DisabledItemHost);
	const { action, submit } = fixture.componentInstance;
	const trigger = screen.getByText('Open');
	await userEvent.click(trigger, { timeout: 4000 });

	const [first, second] = await screen.findAllByRole<HTMLButtonElement>('menuitem');
	expect(first.type).toBe('submit');
	expect(first.form).toBe(screen.getByRole('menu'));
	expect(first.getAttribute('aria-disabled')).toBe('true');
	expect(document.activeElement).toBe(first);
	await userEvent.keyboard(`[${key}]`);
	expect(action).not.toHaveBeenCalled();
	expect(submit).not.toHaveBeenCalled();

	// A plain submit button exercises the same form without closing the menu on selection.
	const control = screen.getByText<HTMLButtonElement>('Submit');
	expect(control.form).toBe(first.form);
	control.focus();
	expect(document.activeElement).toBe(control);
	await userEvent.keyboard(`[${key}]`);
	expect(submit).toHaveBeenCalledTimes(1);

	first.focus();
	await userEvent.keyboard('[ArrowDown]');
	expect(document.activeElement).toBe(second);
	await userEvent.keyboard(`[${key}]`);
	expect(action).toHaveBeenCalledTimes(1);
	expect(document.activeElement).toBe(trigger);
});

@Component({
	imports: [HlmDropdownMenuTrigger, HlmDropdownMenu, HlmDropdownMenuItem, HlmDropdownMenuSubTrigger],
	providers: [Directionality],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<button [hlmDropdownMenuTrigger]="menu">Open</button>
		<ng-template #menu>
			<hlm-dropdown-menu>
				<button hlmDropdownMenuItem [disabled]="disabled()" [hlmDropdownMenuSubTrigger]="sub">More</button>
			</hlm-dropdown-menu>
		</ng-template>
		<ng-template #sub>
			<hlm-dropdown-menu><button hlmDropdownMenuItem>Child</button></hlm-dropdown-menu>
		</ng-template>
	`,
})
class DisabledSubmenuHost {
	public readonly disabled = signal(true);
}

it('only opens a submenu when its trigger is enabled', async () => {
	const { fixture } = await render(DisabledSubmenuHost);
	screen.getByText('Open').click();
	const item = await screen.findByText('More');
	const forward = { key: 'ArrowRight', keyCode: RIGHT_ARROW };
	fireEvent.keyDown(item, forward);
	fireEvent.mouseEnter(item);
	expect(screen.queryByText('Child')).toBeNull();

	fixture.componentInstance.disabled.set(false);
	fixture.detectChanges();
	fireEvent.keyDown(item, forward);
	fireEvent.keyDown(await screen.findByText('Child'), { key: 'Escape', keyCode: ESCAPE });
	expect(screen.queryByText('Child')).toBeNull();
	expect(document.activeElement).toBe(item);
});
