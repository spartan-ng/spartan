import { brnDevMode } from './dev-mode';

// Warn once per object shape, so different kinds of values each get a warning without flooding the console.
const warnedShapes = new Set<string>();

export function stringifyAsLabel(item: any, itemToStringLabel?: (item: any) => string) {
	if (itemToStringLabel && item !== null && item !== undefined) {
		return itemToStringLabel(item) ?? '';
	}
	if (item && typeof item === 'object') {
		if ('label' in item && item.label !== null && item.label !== undefined) {
			return String(item.label);
		}
		if ('value' in item && item.value !== null && item.value !== undefined) {
			return String(item.value);
		}
		const shape = Array.isArray(item) ? null : Object.keys(item).sort().join(',');
		if (brnDevMode && shape !== null && !warnedShapes.has(shape)) {
			warnedShapes.add(shape);
			console.warn(
				'An object value without a "label" or "value" property is being rendered as JSON. ' +
					'Provide an itemToString function to control how it is displayed and matched.',
				item,
			);
		}
	}
	return serializeValue(item);
}

export function serializeValue(value: unknown): string {
	if (value === null || value === undefined) {
		return '';
	}
	if (typeof value === 'string') {
		return value;
	}
	try {
		return JSON.stringify(value);
	} catch {
		return String(value);
	}
}
