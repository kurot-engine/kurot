import { describe, it, expect, vi, afterEach } from 'vitest';
import { Stage } from '../src/kurot/display/Stage.js';
import { DisplayObject } from '../src/kurot/display/DisplayObject.js';
import { StageScaleMode } from '../src/kurot/display/enums/StageScaleMode.js';
import { OrientationMode } from '../src/kurot/display/enums/OrientationMode.js';
import { Event } from '../src/kurot/events/Event.js';

describe('Stage', () => {
	afterEach(() => {
		vi.restoreAllMocks();
	});

	it('setContentSize dispatches RESIZE event', () => {
		const stage = new Stage();
		const fn = vi.fn();
		stage.addEventListener(Event.RESIZE, fn);

		stage.setContentSize(800, 600);

		expect(fn).toHaveBeenCalledOnce();
		expect(stage.stageWidth).toBe(800);
		expect(stage.stageHeight).toBe(600);
	});

	it('scaleMode no-ops on same value', () => {
		const stage = new Stage();
		const fn = vi.fn();
		stage.addEventListener(Event.RESIZE, fn);

		stage.scaleMode = StageScaleMode.SHOW_ALL; // same as default
		expect(fn).not.toHaveBeenCalled();
	});

	it('preserves axis scales on logical resize and handles uniform or invalid input', () => {
		const stage = new Stage();
		const scales = (): number[] => [stage.renderScale, stage.renderScaleX, stage.renderScaleY];
		stage.resize(800, 600, 2, 1.5);
		stage.resize(400, 300);
		expect(scales()).toEqual([2, 2, 1.5]);
		stage.resize(400, 300, 0.5);
		expect(scales()).toEqual([0.5, 0.5, 0.5]);
		stage.resize(400, 300, Number.NaN, 2);
		expect(scales()).toEqual([2, 1, 2]);
		stage.resize(400, 300, 0, Infinity);
		expect(scales()).toEqual([1, 1, 1]);
	});

	it('orientation no-ops on same value', () => {
		const stage = new Stage();
		const fn = vi.fn();
		stage.addEventListener(Event.RESIZE, fn);

		stage.orientation = OrientationMode.AUTO;
		expect(fn).not.toHaveBeenCalled();
	});

	it('is a DisplayObjectContainer (can hold $children)', () => {
		const stage = new Stage();
		const child = new DisplayObject();
		stage.addChild(child);
		expect(stage.numChildren).toBe(1);
		expect(child.parent).toBe(stage);
	});
});
