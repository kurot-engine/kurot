import { describe, expect, it, vi } from 'vitest';
import { Texture } from '@kurot/core';
import { MovieClip } from '../src/kurot/display/MovieClip.js';
import { MovieClipDataFactory } from '../src/kurot/display/MovieClipDataFactory.js';
import { DefaultMovieClipTextureParser, EgretMovieClipTextureParser } from '../src/index.js';
import { MovieClipEvent } from '../src/kurot/display/types.js';

function createFactory(): MovieClipDataFactory {
	return new MovieClipDataFactory(
		{
			mc: {
				hero: {
					frameRate: 20,
					frames: [
						{ res: 'idle', x: -2, y: 3, duration: 2 },
						{ res: 'attack', x: 1, y: -1 },
						{ res: 'after' },
					],
					labels: [{ name: 'attack', frame: 3, end: 4 }],
					events: [{ frame: 3, name: 'hit' }],
				},
			},
			res: {
				idle: { x: 4, y: 5, w: 16, h: 18 },
				attack: { x: 24, y: 5, w: 20, h: 22 },
				after: { x: 48, y: 5, w: 14, h: 16 },
			},
		},
		new Texture(),
	);
}

describe('MovieClipDataFactory', () => {
	it('keeps the legacy parser import and constructor compatible', () => {
		const factory = createFactory();
		expect(factory.atlas).toBeUndefined();
		expect(factory.textureParser).toBeInstanceOf(DefaultMovieClipTextureParser);
		expect(EgretMovieClipTextureParser).toBe(DefaultMovieClipTextureParser);
		expect(factory.mcDataSet?.mc?.hero.frameRate).toBe(20);
	});

	it('parses Egret MC data into expanded frames with atlas regions, offsets, labels, and events', () => {
		const data = createFactory().generateMovieClipData('hero')!;

		expect(data.frameRate).toBe(20);
		expect(data.frameCount).toBe(4);
		expect(data.getFrame(0)?.duration).toBe(50);
		expect(data.getFrame(0)?.texture).toBe(data.getFrame(1)?.texture);
		expect(data.getFrame(0)?.texture).toMatchObject({
			bitmapX: 4,
			bitmapY: 5,
			bitmapWidth: 16,
			bitmapHeight: 18,
			offsetX: -2,
			offsetY: 3,
			textureWidth: 16,
			textureHeight: 18,
		});
		expect(data.getFrame(2)?.texture).toMatchObject({
			bitmapWidth: 20,
			bitmapHeight: 22,
			offsetX: 1,
			offsetY: -1,
			textureWidth: 20,
			textureHeight: 22,
		});
		expect(data.getFrameLabelRange('attack')).toEqual({ name: 'attack', startFrame: 2, endFrame: 3 });
		expect(data.getFrame(2)?.event).toBe('hit');
	});

	it('allows projects to replace the Egret frame texture conversion rule', () => {
		const customTexture = new Texture();
		const createFrameTexture = vi.fn(() => customTexture);
		const factory = new MovieClipDataFactory(undefined, undefined, { createFrameTexture });

		factory.mcDataSet = createFactory().mcDataSet;
		factory.texture = new Texture();
		const data = factory.generateMovieClipData('hero')!;

		expect(createFrameTexture).toHaveBeenCalledWith(
			factory.spriteSheet,
			expect.objectContaining({
				name: 'hero:0:idle',
				bitmapWidth: 16,
				bitmapHeight: 18,
				offsetX: -2,
				offsetY: 3,
			}),
		);
		expect(data.getFrame(0)?.texture).toBe(customTexture);
	});

	it('uses label ranges when MovieClip plays a named Egret label', () => {
		const data = createFactory().generateMovieClipData('hero')!;
		const clip = new MovieClip(data);
		const loops = vi.fn();
		const hits = vi.fn();
		clip.addEventListener(MovieClipEvent.LOOP_COMPLETE, loops);
		clip.addEventListener('hit', hits);

		clip.gotoAndPlay('attack', -1);
		expect(clip.currentFrame).toBe(3);
		expect(hits).toHaveBeenCalledTimes(1);

		clip.advanceFrame();
		expect(clip.currentFrame).toBe(4);
		expect(loops).not.toHaveBeenCalled();

		clip.advanceFrame();
		expect(clip.currentFrame).toBe(3);
		expect(loops).toHaveBeenCalledTimes(1);
		expect(hits).toHaveBeenCalledTimes(2);
	});

	it('caches generated data by default and supports cache invalidation', () => {
		const factory = createFactory();
		const first = factory.generateMovieClipData('hero');
		const second = factory.generateMovieClipData('hero');
		expect(first).toBe(second);

		factory.clearCache();
		const third = factory.generateMovieClipData('hero');
		expect(third).not.toBe(first);

		factory.enableCache = false;
		expect(factory.generateMovieClipData('hero')).not.toBe(factory.generateMovieClipData('hero'));
	});

	it('selects the first clip by default and returns undefined for unknown clips', () => {
		const factory = createFactory();

		expect(factory.generateMovieClipData()).toBeDefined();
		expect(factory.generateMovieClipData('missing')).toBeUndefined();
	});

	it('rejects invalid Egret frame duration and label/event frame references', () => {
		const atlas = new Texture();
		const invalidDuration = new MovieClipDataFactory({ mc: { bad: { frames: [{ duration: 0 }] } } }, atlas);
		expect(() => invalidDuration.generateMovieClipData('bad')).toThrow(RangeError);

		const invalidLabel = new MovieClipDataFactory(
			{ mc: { bad: { frames: [{}], labels: [{ name: 'bad', frame: 2 }] } } },
			atlas,
		);
		expect(() => invalidLabel.generateMovieClipData('bad')).toThrow(RangeError);
	});
});

describe('paged MovieClip ownership', () => {
	const atlas = {
		format: 'kurot.movieclip' as const,
		version: 1 as const,
		pages: ['a.png', 'b.png'].map(file => ({ file, width: 4, height: 4 })),
		regions: { a: { page: 0, x: 0, y: 0, w: 4, h: 4 }, b: { page: 1, x: 0, y: 0, w: 4, h: 4 } },
		clips: { run: { frames: [{ res: 'a' }, { res: 'b', x: -4 }] } },
	};

	it('rolls back late arrivals and rejects invalid references before loading', async () => {
		const release = vi.fn();
		await expect(
			MovieClipDataFactory.loadPages(
				atlas,
				async file => {
					if (file === 'a.png') {
						throw Error('missing');
					}
					await Promise.resolve();
					return new Texture();
				},
				release,
			),
		).rejects.toThrow('missing');
		expect(release).toHaveBeenCalledTimes(1);
		const load = vi.fn();
		await expect(MovieClipDataFactory.loadPages({ ...atlas, regions: {} }, load, release)).rejects.toThrow(
			/Missing/,
		);
		expect(load).not.toHaveBeenCalled();
	});

	it('binds local regions to independent textures and releases once', async () => {
		const { BitmapData } = await import('@kurot/core');
		const release = vi.fn();
		const loaded = await MovieClipDataFactory.loadPages(
			atlas,
			async () => {
				const t = new Texture();
				t.setBitmapData(new BitmapData({ width: 4, height: 4 } as HTMLImageElement));
				return t;
			},
			release,
		);
		expect(loaded.factory.atlas).toBe(atlas);
		expect(loaded.factory.mcDataSet?.mc).toBe(atlas.clips);
		expect(loaded.factory.mcDataSet?.res).toBe(atlas.regions);
		expect(loaded.factory.mcDataSet).toBe(loaded.factory.mcDataSet);
		const data = loaded.factory.generateMovieClipData()!;
		expect(data.getFrame(0)?.texture?.bitmapData).not.toBe(data.getFrame(1)?.texture?.bitmapData);
		expect(data.getFrame(1)?.texture?.offsetX).toBe(-4);
		loaded.dispose();
		loaded.dispose();
		expect(release).toHaveBeenCalledTimes(2);
	});
});

describe('optional GPU pages', () => {
	const page = { file: 'hero.ktx2', block: 4 as const, width: 8, height: 8, bytes: 180, sha256: 'test' };
	it('uses the original PNG on decode failure and releases the borrowed handle once', async () => {
		const release = vi.fn(),
			onFallback = vi.fn(),
			png = vi.fn(async () => new Texture());
		const lease = await MovieClipDataFactory.loadAtlas({ gpuPages: [page] }, 'hero.png', {
			png,
			release,
			onFallback,
			gpu: async () => {
				throw Error('corrupt');
			},
		});
		expect(onFallback).toHaveBeenCalledOnce();
		expect(png).toHaveBeenCalledWith('hero.png');
		lease.dispose();
		lease.dispose();
		expect(release).toHaveBeenCalledOnce();
	});
	it('rolls back an owned page when the next sibling fails', async () => {
		const texture = new Texture();
		const dispose = vi.spyOn(texture, 'dispose');
		const release = vi.fn();
		await expect(
			MovieClipDataFactory.loadAtlas(
				{
					format: 'kurot.movieclip',
					version: 1,
					clips: {},
					regions: {},
					pages: [
						{ file: 'a.png', width: 8, height: 8 },
						{ file: 'b.png', width: 8, height: 8 },
					],
					gpuPages: [page],
				},
				'unused.png',
				{
					png: async () => {
						throw Error('missing');
					},
					release,
					gpu: async () => texture,
				},
			),
		).rejects.toThrow('missing');
		expect(dispose).toHaveBeenCalledOnce();
		expect(release).not.toHaveBeenCalled();
	});
});
