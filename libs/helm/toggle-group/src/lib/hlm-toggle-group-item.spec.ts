import { ChangeDetectionStrategy, Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { HlmToggleGroup } from './hlm-toggle-group';
import { HlmToggleGroupItem } from './hlm-toggle-group-item';

@Component({
	imports: [HlmToggleGroup, HlmToggleGroupItem],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-toggle-group variant="outline" size="sm">
			<button hlmToggleGroupItem value="a" data-testid="inherits">A</button>
			<button hlmToggleGroupItem value="b" variant="default" size="lg" data-testid="overrides">B</button>
		</hlm-toggle-group>
	`,
})
class ToggleGroupHost {}

describe('HlmToggleGroupItem', () => {
	it('uses the variant and size of its group when it sets none', async () => {
		await render(ToggleGroupHost);

		const item = screen.getByTestId('inherits');
		expect(item.getAttribute('data-variant')).toBe('outline');
		expect(item.getAttribute('data-size')).toBe('sm');
	});

	it('overrides the variant and size of its group', async () => {
		await render(ToggleGroupHost);

		const item = screen.getByTestId('overrides');
		expect(item.getAttribute('data-variant')).toBe('default');
		expect(item.getAttribute('data-size')).toBe('lg');
	});
});
