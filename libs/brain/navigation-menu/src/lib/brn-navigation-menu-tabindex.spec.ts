import { ChangeDetectionStrategy, Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { BrnNavigationMenu } from './brn-navigation-menu';
import { BrnNavigationMenuItem } from './brn-navigation-menu-item';
import { BrnNavigationMenuLink } from './brn-navigation-menu-link';
import { BrnNavigationMenuList } from './brn-navigation-menu-list';
import { BrnNavigationMenuTrigger } from './brn-navigation-menu-trigger';

@Component({
	imports: [
		BrnNavigationMenu,
		BrnNavigationMenuItem,
		BrnNavigationMenuLink,
		BrnNavigationMenuList,
		BrnNavigationMenuTrigger,
	],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<nav brnNavigationMenu>
			<ul brnNavigationMenuList>
				<li brnNavigationMenuItem>
					<button brnNavigationMenuTrigger tabindex="-1">Navigation trigger</button>
				</li>
				<li brnNavigationMenuItem>
					<a brnNavigationMenuLink href="#" tabindex="-1">Navigation link</a>
				</li>
			</ul>
		</nav>
	`,
})
class NavigationTabIndexHost {}

describe('BrnNavigationMenu tabindex', () => {
	it('preserves a tabindex on triggers and links', async () => {
		await render(NavigationTabIndexHost);
		expect(screen.getByRole('button', { name: 'Navigation trigger' }).getAttribute('tabindex')).toBe('-1');
		expect(screen.getByRole('link', { name: 'Navigation link' }).getAttribute('tabindex')).toBe('-1');
	});
});
