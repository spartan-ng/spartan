import { Component, inject, signal } from '@angular/core';
import { FormBuilder, FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { BrnColorPickerImports, type BrnColorSwatchOption } from '@spartan-ng/brain/color-picker';
import { HlmButtonImports } from '@spartan-ng/helm/button';
import { HlmColorPicker, HlmColorPickerImports } from '@spartan-ng/helm/color-picker';
import { HlmFieldImports } from '@spartan-ng/helm/field';
import { HlmPopoverImports } from '@spartan-ng/helm/popover';
import { argsToTemplate, type Meta, moduleMetadata, type StoryObj } from '@storybook/angular';

interface ColorPickerStoryArgs {
	value: string | null;
	disabled: boolean;
	swatches: BrnColorSwatchOption[];
	noneLabel: string;
	autoCloseOnSelect: boolean;
}

const SWATCHES: BrnColorSwatchOption[] = [
	{ value: '#cf222e', label: 'Red' },
	{ value: '#bf8700', label: 'Gold' },
	{ value: '#1a7f37', label: 'Green' },
	{ value: '#0969da', label: 'Blue' },
	{ value: '#8250df', label: 'Violet' },
	{ value: '#ffffff', label: 'White' },
	{ value: '#000000', label: 'Black' },
];

@Component({
	selector: 'color-picker-validation-tester',
	imports: [HlmColorPickerImports, HlmPopoverImports, HlmFieldImports, ReactiveFormsModule, HlmButtonImports],
	template: `
		<form [formGroup]="form" class="max-w-xs space-y-3">
			<div hlmField>
				<!-- eslint-disable-next-line @angular-eslint/template/label-has-associated-control -->
				<label hlmFieldLabel>Accent color</label>
				<hlm-color-picker formControlName="color">
					<hlm-color-picker-trigger class="w-full" />
					<hlm-color-picker-content *hlmPopoverPortal>
						<hlm-color-area aria-label="Shade" />
						<hlm-color-hue aria-label="Hue" />
						<hlm-color-code />
						<button hlmColorClear>No color</button>
					</hlm-color-picker-content>
				</hlm-color-picker>
				<hlm-field-error>Choose a color before continuing.</hlm-field-error>
			</div>

			<div class="flex gap-2">
				<button hlmBtn type="button" (click)="form.markAllAsTouched()">Validate</button>
				<button hlmBtn variant="outline" type="button" (click)="form.reset()">Reset</button>
			</div>
		</form>
	`,
})
class ColorPickerValidationTester {
	public readonly form = inject(FormBuilder).group({
		color: new FormControl<string | null>(null, Validators.required),
	});
}

const meta: Meta<ColorPickerStoryArgs> = {
	title: 'Color Picker',
	component: HlmColorPicker,
	tags: ['autodocs'],
	args: {
		value: '#1a7f37',
		disabled: false,
		swatches: SWATCHES,
		noneLabel: 'No color',
		autoCloseOnSelect: false,
	},
	decorators: [
		moduleMetadata({
			imports: [BrnColorPickerImports, HlmColorPickerImports, HlmPopoverImports, ColorPickerValidationTester],
		}),
	],
};

export default meta;
type Story = StoryObj<ColorPickerStoryArgs>;

export const Default: Story = {
	render: (args) => ({
		props: args,
		template: /* HTML */ `
			<hlm-color-picker ${argsToTemplate(args)} (valueChange)="value = $event">
				<hlm-color-picker-trigger class="w-48" aria-label="Color" />
				<hlm-color-picker-content *hlmPopoverPortal aria-label="Color">
					<hlm-color-swatches aria-label="Ready colors" />
					<hlm-color-area aria-label="Shade" />
					<hlm-color-hue aria-label="Hue" />
					<hlm-color-code />
					<hlm-color-contrast against="#ffffff">Hard to read on white.</hlm-color-contrast>
					<button hlmColorClear>No color</button>
				</hlm-color-picker-content>
			</hlm-color-picker>

			<div>{{ value ?? 'none' }}</div>
		`,
	}),
};

export const Swatches: Story = {
	args: {
		value: null,
		swatches: [{ value: null, label: 'Automatic' }, ...SWATCHES],
		autoCloseOnSelect: true,
	},
	render: (args) => ({
		props: args,
		template: /* HTML */ `
			<hlm-color-picker ${argsToTemplate(args)} (valueChange)="value = $event">
				<hlm-color-picker-trigger class="w-48" aria-label="Text color" />
				<hlm-color-picker-content *hlmPopoverPortal aria-label="Text color" class="w-52">
					<hlm-color-swatches aria-label="Colors" />
				</hlm-color-picker-content>
			</hlm-color-picker>
		`,
	}),
};

export const Inline: Story = {
	render: () => ({
		props: { color: signal('#0969da') },
		template: /* HTML */ `
			<div brnColorPicker class="flex w-64 flex-col gap-3" [(value)]="color">
				<hlm-color-area aria-label="Shade" />
				<hlm-color-hue aria-label="Hue" />
				<hlm-color-code />
			</div>
		`,
	}),
};

export const Disabled: Story = {
	args: { disabled: true },
	render: (args) => ({
		props: args,
		template: /* HTML */ `
			<hlm-color-picker ${argsToTemplate(args)}>
				<hlm-color-picker-trigger class="w-48" aria-label="Color" />
			</hlm-color-picker>
		`,
	}),
};

export const Validation: Story = {
	name: 'Reactive Validation',
	render: () => ({
		template: `<color-picker-validation-tester></color-picker-validation-tester>`,
	}),
};
