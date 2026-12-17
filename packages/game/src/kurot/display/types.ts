import type { Texture } from '@kurot/core';

/**
 * One logical runtime frame in MovieClipData.
 *
 * Indices used by MovieClipData are 0-based; MovieClip exposes its public
 * currentFrame value as a 1-based frame number.
 */
export interface MovieClipFrame {
	/**
	 * Texture displayed for this logical frame; undefined represents a blank frame.
	 */
	texture?: Texture;
	/**
	 * Timing metadata in milliseconds for an external animation scheduler.
	 * MovieClip does not consume this value when advanceFrame() is called.
	 */
	duration: number;
	/**
	 * Optional label that begins at this 0-based runtime frame.
	 */
	label?: string;
	/**
	 * Custom event name dispatched after this frame becomes current.
	 */
	event?: string;
}

/**
 * A named, inclusive range of 0-based runtime frames.
 *
 * MovieClip.gotoAndPlay(name) starts at startFrame and loops or completes at
 * endFrame instead of traversing the full data set.
 */
export interface MovieClipLabel {
	name: string;
	/**
	 * First frame in the inclusive range.
	 */
	startFrame: number;
	/**
	 * Last frame in the inclusive range.
	 */
	endFrame: number;
}

/**
 * A rectangular atlas region in pixels.
 * x/y are atlas coordinates; w/h are the cropped bitmap dimensions.
 */
export interface MovieClipRegion {
	/**
	 * Left edge of the cropped bitmap in page pixels.
	 */
	x: number;
	/**
	 * Top edge of the cropped bitmap in page pixels.
	 */
	y: number;
	/**
	 * Cropped width in pixels.
	 */
	w: number;
	/**
	 * Cropped height in pixels.
	 */
	h: number;
}

/**
 * A key frame in a MovieClip timeline.
 *
 * MovieClipDataFactory expands duration into that many logical runtime frames.
 */
export interface MovieClipKeyframe {
	/**
	 * Key in the atlas regions table; omit it for a blank frame.
	 */
	res?: string;
	/**
	 * Horizontal display offset applied to the generated frame texture; defaults to 0.
	 */
	x?: number;
	/**
	 * Vertical display offset applied to the generated frame texture; defaults to 0.
	 */
	y?: number;
	/**
	 * Positive integer number of logical frames occupied by this key frame; defaults to 1.
	 */
	duration?: number;
}

/**
 * A named playback range.
 *
 * frame and end are 1-based logical frame numbers after key-frame durations
 * have been expanded. end is inclusive and defaults to frame.
 */
export interface MovieClipLabelData {
	/**
	 * Name accepted by the playback methods.
	 */
	name: string;
	/**
	 * First 1-based logical frame in the range.
	 */
	frame: number;
	/**
	 * Last inclusive 1-based logical frame in the range.
	 */
	end?: number;
}

/**
 * A custom event emitted when a logical frame becomes current.
 * frame is a 1-based logical frame number after duration expansion.
 */
export interface MovieClipEventData {
	/**
	 * One-based logical frame after duration expansion.
	 */
	frame: number;
	/**
	 * Custom event dispatched on entering the frame.
	 */
	name: string;
}

/**
 * Exported data for one named MovieClip animation.
 *
 * frameRate becomes MovieClipData.frameRate timing metadata; the external
 * scheduler decides when MovieClip.advanceFrame() is called.
 */
export interface MovieClipDefinition {
	/**
	 * Playback rate in frames per second. Defaults to 24.
	 */
	frameRate?: number;
	/**
	 * Keyframes in playback order.
	 */
	frames?: MovieClipKeyframe[];
	/**
	 * Named ranges on the expanded timeline.
	 */
	labels?: MovieClipLabelData[];
	/**
	 * Custom events on the expanded timeline.
	 */
	events?: MovieClipEventData[];
}

/**
 * A native ASTC variant of one PNG page. Both files use identical dimensions and cut coordinates.
 */
export interface MovieClipGpuPage {
	/**
	 * Sibling KTX2 filename resolved using the same asset mapping as PNG.
	 */
	file: string;
	/**
	 * Original page width in pixels.
	 */
	width: number;
	/**
	 * Original page height in pixels.
	 */
	height: number;
	/**
	 * Side length of a square ASTC block in pixels.
	 */
	block: 4 | 5 | 6;
	/**
	 * Complete KTX2 file length in bytes, including headers and compressed payload.
	 */
	bytes: number;
	/**
	 * Lowercase hexadecimal SHA-256 digest of the entire KTX2 file.
	 */
	sha256: string;
}

/**
 * Egret MovieClip exporter JSON accepted by MovieClipDataFactory.
 * mc maps animation names to timelines; res maps frame resource names to atlas regions.
 */
export interface LegacyMovieClipDataSet {
	/**
	 * Optional single-page variant. Omit it to load the original PNG only.
	 */
	gpuPages?: MovieClipGpuPage[];
	/**
	 * Legacy animation definitions by clip name.
	 */
	mc?: Record<string, MovieClipDefinition>;
	/**
	 * Legacy resource rectangles on one sheet.
	 */
	res?: Record<string, MovieClipRegion>;
}

/**
 * Events dispatched by MovieClip during frame changes and playback boundaries.
 */
export const MovieClipEvent = {
	/**
	 * Dispatched after a finite playback session reaches its final frame and stops.
	 */
	COMPLETE: 'complete',
	/**
	 * Dispatched after a completed cycle that will continue with another cycle.
	 */
	LOOP_COMPLETE: 'loopComplete',
	/**
	 * Dispatched when MovieClip makes a valid logical frame current.
	 */
	FRAME_CHANGE: 'frameChange',
} as const;

/**
 * Union of the built-in MovieClip event names. Custom frame-event names remain strings.
 */
export type MovieClipEventType = (typeof MovieClipEvent)[keyof typeof MovieClipEvent];

/**
 * One logical animation atlas. Region coordinates are local to the named PNG page.
 */
export interface MovieClipAtlas {
	/**
	 * Optional variants in PNG page order. Each failed or unsupported page falls back to its corresponding PNG.
	 */
	gpuPages?: MovieClipGpuPage[];
	/**
	 * Identifies the native multi-page descriptor.
	 */
	format: 'kurot.movieclip';
	/**
	 * Schema revision understood by the loader.
	 */
	version: 1;
	/**
	 * Sibling PNG files in page order, with their exact pixel dimensions.
	 */
	pages: { file: string; width: number; height: number }[];
	/**
	 * Named timelines with registration-relative offsets and one-based labels.
	 */
	clips: Record<string, MovieClipDefinition>;
	/**
	 * Page-local pixel rectangles with a zero-based page index.
	 */
	regions: Record<string, MovieClipRegion & { page: number }>;
}

/**
 * Compatibility name for MovieClipRegion.
 * @deprecated Use MovieClipRegion.
 */
export interface EgretMovieClipResourceData extends MovieClipRegion {}

/**
 * Compatibility name for MovieClipKeyframe.
 * @deprecated Use MovieClipKeyframe.
 */
export interface EgretMovieClipFrameData extends MovieClipKeyframe {}

/**
 * Compatibility name for MovieClipLabelData.
 * @deprecated Use MovieClipLabelData.
 */
export interface EgretMovieClipLabelData extends MovieClipLabelData {}

/**
 * Compatibility name for MovieClipEventData.
 * @deprecated Use MovieClipEventData.
 */
export interface EgretMovieClipEventData extends MovieClipEventData {}

/**
 * Compatibility name for LegacyMovieClipDataSet.
 * @deprecated Use LegacyMovieClipDataSet.
 */
export interface EgretMovieClipDataSet extends LegacyMovieClipDataSet {}

/**
 * Compatibility name for MovieClipDefinition.
 * @deprecated Use MovieClipDefinition.
 */
export interface EgretMovieClipData extends MovieClipDefinition {}
