import { type ExistingProvider, inject, InjectionToken, type Type } from '@angular/core';
import type { BrnColorPicker } from './brn-color-picker';

const BrnColorPickerToken = new InjectionToken<BrnColorPicker>('BrnColorPickerToken');

export function provideBrnColorPicker(picker: Type<BrnColorPicker>): ExistingProvider {
	return { provide: BrnColorPickerToken, useExisting: picker };
}

export function injectBrnColorPicker(): BrnColorPicker {
	return inject(BrnColorPickerToken);
}
