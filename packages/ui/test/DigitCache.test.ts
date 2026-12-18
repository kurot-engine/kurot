import { describe, expect, it } from 'vitest';
import { EditableText, EffectLabel, Label, PropertyEvent } from '../src/index.js';

describe('digit cache opt-in', () => {
	for (const Control of [Label, EffectLabel]) {
		it(Control.name + ' preserves authored values and text notifications', () => {
			const label = new Control('1.00x');
			const changes: string[] = [];
			label.addEventListener(PropertyEvent.PROPERTY_CHANGE, event => changes.push(event.property));
			const children = label.numChildren;
			expect(label.cacheDigits).toBe(false);
			label.size = 42;
			label.cacheDigits = true;
			label.cacheDigits = true;
			expect(label.cacheDigits).toBe(true);
			expect(label.numChildren).toBe(children + 1);
			label.text = '1.01x';
			label.text = '1.01x';
			label.text = '余额 128';
			label.cacheDigits = false;
			expect(label.numChildren).toBe(children);
			expect(label.text).toBe('余额 128');
			expect(label.size).toBe(42);
			expect(changes).toEqual(['text', 'text']);
		});
	}

	it('keeps editable text on its native input path', () => {
		const label = new EditableText();
		label.text = '100';
		const children = label.numChildren;
		label.cacheDigits = true;
		expect(label.cacheDigits).toBe(false);
		expect(label.numChildren).toBe(children);
		expect(label.text).toBe('100');
	});
});
