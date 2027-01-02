import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { BrnCombobox, BrnComboboxMultiple } from '@spartan-ng/brain/combobox';
import { HlmComboboxImports } from '../../index';

// Lets the popover open transition settle.
const flush = async () => {
	await new Promise((resolve) => setTimeout(resolve, 0));
	await new Promise((resolve) => setTimeout(resolve, 0));
};

@Component({
	selector: 'hlm-combobox-disabled-host',
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-combobox [disabled]="disabled()" [(value)]="value">
			<hlm-combobox-input />
			<hlm-combobox-content *hlmComboboxPortal>
				<div hlmComboboxList>
					<hlm-combobox-item value="locked" disabled>Locked</hlm-combobox-item>
					<hlm-combobox-item value="open">Open</hlm-combobox-item>
				</div>
			</hlm-combobox-content>
		</hlm-combobox>
	`,
})
class HlmComboboxDisabledHost {
	public readonly disabled = signal(false);
	public readonly value = signal<string | null>(null);
}

@Component({
	selector: 'hlm-combobox-multiple-disabled-host',
	imports: [HlmComboboxImports],
	changeDetection: ChangeDetectionStrategy.OnPush,
	template: `
		<hlm-combobox-multiple [(value)]="selected">
			<hlm-combobox-chips>
				<input hlmComboboxChipInput />
			</hlm-combobox-chips>
			<hlm-combobox-content *hlmComboboxPortal>
				<div hlmComboboxList>
					<hlm-combobox-item value="anna" disabled>Anna</hlm-combobox-item>
					<hlm-combobox-item value="ben">Ben</hlm-combobox-item>
				</div>
			</hlm-combobox-content>
		</hlm-combobox-multiple>
	`,
})
class HlmComboboxMultipleDisabledHost {
	public readonly selected = signal<string[] | null>(['anna']);
}

describe('HlmCombobox disabled active item', () => {
	afterEach(() => {
		document.querySelectorAll('.cdk-overlay-container').forEach((el) => el.remove());
	});

	it('ignores pointer interaction when the combobox is disabled while open', async () => {
		const fixture = TestBed.createComponent(HlmComboboxDisabledHost);
		fixture.detectChanges();

		const combobox = fixture.debugElement.query(By.directive(BrnCombobox)).injector.get(BrnCombobox);
		combobox.open();
		fixture.detectChanges();
		await flush();

		const [locked, option] = document.querySelectorAll<HTMLElement>('[role="option"]');
		fixture.componentInstance.disabled.set(true);
		fixture.detectChanges();

		const active = combobox.keyManager.activeItem;
		option.dispatchEvent(new MouseEvent('mouseenter'));
		option.click();
		expect(combobox.value()).toBeNull();
		expect(combobox.keyManager.activeItem).toBe(active);
		expect(option.getAttribute('aria-disabled')).toBe('true');
		expect(option.hasAttribute('data-disabled')).toBe(true);

		fixture.componentInstance.disabled.set(false);
		fixture.detectChanges();
		expect(locked.getAttribute('aria-disabled')).toBe('true');
		expect(option.hasAttribute('data-disabled')).toBe(false);
		option.click();
		expect(combobox.value()).toBe('open');
		fixture.destroy();
	});

	it('does not toggle the active item after a form disables an open multiple combobox', async () => {
		const fixture = TestBed.createComponent(HlmComboboxMultipleDisabledHost);
		fixture.detectChanges();

		const combobox = fixture.debugElement.query(By.directive(BrnComboboxMultiple)).injector.get(BrnComboboxMultiple);
		combobox.open();
		fixture.detectChanges();
		await flush();

		combobox.keyManager.setActiveItem(1);
		expect(combobox.keyManager.activeItem?.value()).toBe('ben');
		combobox.setDisabledState(true);
		fixture.detectChanges();
		combobox.selectActiveItem();

		expect(combobox.value()).toEqual(['anna']);
		fixture.destroy();
	});

	// Regression (#1747): setActiveItem() ignores skipPredicate, so a disabled option can be the
	// active item and committing it on Enter must be a no-op.
	it('does not commit a disabled active option on Enter', async () => {
		const fixture = TestBed.createComponent(HlmComboboxDisabledHost);
		fixture.detectChanges();

		const combobox = fixture.debugElement.query(By.directive(BrnCombobox)).injector.get(BrnCombobox);
		combobox.open();
		combobox.keyManager.setActiveItem(0);
		fixture.detectChanges();
		await flush();

		const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
		input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		fixture.detectChanges();
		await flush();

		expect(combobox.value()).toBeNull();
		fixture.destroy();
	});

	it('does not toggle a disabled active option on Enter when multiple', async () => {
		const fixture = TestBed.createComponent(HlmComboboxMultipleDisabledHost);
		fixture.detectChanges();

		const combobox = fixture.debugElement.query(By.directive(BrnComboboxMultiple)).injector.get(BrnComboboxMultiple);
		combobox.open();
		combobox.keyManager.setActiveItem(0);
		fixture.detectChanges();
		await flush();

		const input: HTMLInputElement = fixture.nativeElement.querySelector('input');
		input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }));
		fixture.detectChanges();
		await flush();

		expect(combobox.value()).toEqual(['anna']);
		fixture.destroy();
	});
});
