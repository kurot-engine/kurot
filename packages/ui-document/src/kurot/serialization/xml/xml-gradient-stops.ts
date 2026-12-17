import { gradientStopsError, isUIGradientStops } from '../../model/UIGradientStops.js';
import type { UIGradientStops } from '../../model/UIGradientStops.js';
import type { UIPropertyValue } from '../../model/UIPropertyValue.js';
import type { XMLElement } from './xml-parser.js';
import { decodeXMLValue, encodeXMLValue, escapeXML } from './xml-values.js';

const COLOR = { valueType: 'number', format: 'color' } as const;

/**
 * Decode metadata without creating nodes, part IDs or child positions.
 */
export function parseGradientStops(element: XMLElement, id: string): UIGradientStops {
	const path = `${id}.${element.name}`;
	if (Object.keys(element.attributes).length > 0) {
		throw new Error(`${path} does not accept attributes.`);
	}
	const stops = element.children.map((child, index) => {
		const { offset, color } = child.attributes;
		if (child.name !== 'ColorStop' || child.children.length || Object.keys(child.attributes).length !== 2 ||
			offset === undefined || color === undefined) {
			throw new Error(`${path}[${index}] requires <ColorStop offset="..." color="..." />.`);
		}
		try {
			return { offset: decodeXMLValue(offset), color: decodeXMLValue(color, COLOR) };
		} catch (cause) {
			throw new Error(`${path}[${index}] ${String(cause)}`, { cause });
		}
	});
	if (!isUIGradientStops(stops)) {
		throw new Error(`${path} ${gradientStopsError(stops)}.`);
	}
	return stops;
}

/**
 * Preserve the distinction between an omitted property and an explicit solid-fill override.
 */
export function serializeGradientStops(value: UIPropertyValue, depth: number, name: string): string[] {
	if (!isUIGradientStops(value)) {
		throw new Error(`${name} ${gradientStopsError(value)}.`);
	}
	const indent = '    '.repeat(depth);
	if (value.length === 0) {
		return [`${indent}<${name} />`];
	}
	const lines = [`${indent}<${name}>`];
	for (const stop of value) {
		const color = escapeXML(encodeXMLValue(stop.color, COLOR)!);
		lines.push(`${indent}    <ColorStop offset="${stop.offset}" color="${color}" />`);
	}
	lines.push(`${indent}</${name}>`);
	return lines;
}
