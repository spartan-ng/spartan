import { type ExistingProvider, inject, InjectionToken, type Type } from '@angular/core';
import type { BrnColorArea } from './brn-color-area';

const BrnColorAreaToken = new InjectionToken<BrnColorArea>('BrnColorAreaToken');

export function provideBrnColorArea(area: Type<BrnColorArea>): ExistingProvider {
	return { provide: BrnColorAreaToken, useExisting: area };
}

export function injectBrnColorArea(): BrnColorArea {
	return inject(BrnColorAreaToken);
}
