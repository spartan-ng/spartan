import { type ExistingProvider, inject, InjectionToken, type Type } from '@angular/core';
import type { BrnColorSwatches } from './brn-color-swatches';

const BrnColorSwatchesToken = new InjectionToken<BrnColorSwatches>('BrnColorSwatchesToken');

export function provideBrnColorSwatches(swatches: Type<BrnColorSwatches>): ExistingProvider {
	return { provide: BrnColorSwatchesToken, useExisting: swatches };
}

export function injectBrnColorSwatches(): BrnColorSwatches {
	return inject(BrnColorSwatchesToken);
}
