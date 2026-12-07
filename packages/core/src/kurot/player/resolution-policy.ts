/**
 * Opt-in device density tracking. All limits apply to the fitted canvas,
 * independently of logical stage coordinates and source texture density.
 */
export interface ResolutionPolicy {
	/** Positive upper bound on device pixel ratio. Omit to follow native density. */
	readonly maxResolution?: number;
	/** Positive integer limit on backing pixels, including both axes. */
	readonly maxPixels?: number;
	/** Positive integer limit per backing dimension, in pixels. */
	readonly maxDimension?: number;
}

export function validatePolicy(policy: ResolutionPolicy): void {
	const { maxResolution, maxPixels, maxDimension } = policy;
	if (maxResolution !== undefined && (!Number.isFinite(maxResolution) || maxResolution <= 0)) {
		throw new RangeError('maxResolution must be finite and positive.');
	}
	for (const [name, value] of Object.entries({ maxPixels, maxDimension })) {
		if (value !== undefined && (!Number.isSafeInteger(value) || value < 1)) {
			throw new RangeError(name + ' must be a positive safe integer.');
		}
	}
}

export function fitResolution(
	width: number,
	height: number,
	device: number,
	policy: ResolutionPolicy,
	hardwareLimit: number = Infinity,
): { resolution: number; width: number; height: number } {
	const w = Math.max(1, width);
	const h = Math.max(1, height);
	const pixels = policy.maxPixels ?? Infinity;
	const side = Math.min(policy.maxDimension ?? Infinity, hardwareLimit, pixels);
	const resolution = Math.min(
		Number.isFinite(device) && device > 0 ? device : 1,
		policy.maxResolution ?? Infinity,
		side / w,
		side / h,
		Math.sqrt(pixels / (w * h)),
	);
	let x = Math.max(1, Math.round(w * resolution));
	let y = Math.max(1, Math.round(h * resolution));
	// Rounding both axes up can exceed even an exact square-root budget.
	if (x * y > pixels) {
		x = Math.max(1, Math.floor(w * resolution));
		y = Math.max(1, Math.floor(h * resolution));
	}
	return { resolution, width: x, height: y };
}
