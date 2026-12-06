export type AtlasErrorCode =
	'invalid-input' | 'invalid-options' | 'atlas-overflow' | 'palette-overflow' | 'invalid-png';

/**
 * Stable failure category for tooling; no input files or output files are changed.
 */
export class AtlasError extends Error {
	public readonly reason?: 'oversized-source' | 'insufficient-area' | 'search-exhausted' | 'byte-limit';
	public readonly code: AtlasErrorCode;

	public constructor(
		code: AtlasErrorCode,
		message: string,
		options?: ErrorOptions & { reason?: AtlasError['reason'] },
	) {
		super(message, options);
		this.name = 'AtlasError';
		this.code = code;
		if (options?.reason) {
			this.reason = options.reason;
		}
	}
}
