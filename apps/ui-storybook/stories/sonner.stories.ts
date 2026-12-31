import { Component, input } from '@angular/core';
import { toast, type ToastOptions } from '@spartan-ng/brain/sonner';
import { HlmButton } from '@spartan-ng/helm/button';
import { HlmToaster } from '@spartan-ng/helm/sonner';
import type { Meta, StoryObj } from '@storybook/angular';

@Component({
	selector: 'sonner-story',
	imports: [HlmToaster, HlmButton],
	template: `
		<hlm-toaster [toastOptions]="toastOptions()" />
		<button hlmBtn (click)="showToast()">Show Toast</button>
	`,
})
export class SonnerStory {
	public readonly toastOptions = input<ToastOptions>({});

	showToast() {
		toast('Event has been created', {
			description: 'Sunday, December 03, 2023 at 9:00 AM',
			action: {
				label: 'Undo',
				onClick: () => console.log('Undo'),
			},
		});
	}
}

const meta: Meta<SonnerStory> = {
	title: 'Sonner',
	component: SonnerStory,
	tags: ['autodocs'],
	args: { toastOptions: {} },
	parameters: {
		// Toast state is global, so inline docs stories would all render every toast.
		docs: { story: { inline: false, iframeHeight: 240 } },
	},
};

export default meta;
type Story = StoryObj<SonnerStory>;

export const Default: Story = {};

export const Countdown: Story = {
	args: { toastOptions: { showProgress: true, duration: 8000 } },
};
