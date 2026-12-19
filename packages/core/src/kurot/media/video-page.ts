// One listener set for the page. A source acquired while an existing pool
// is in the page cache must also wait for pageshow, even if visibility lags.
const observers = new Set<(hidden: boolean) => void>();
let away = false;
let hidden = false;

function update(): void {
	const next = away || document.hidden;
	if (hidden !== next) {
		hidden = next;
		const errors: unknown[] = [];
		for (const observer of observers) {
			try {
				observer(next);
			} catch (error) {
				errors.push(error);
			}
		}
		if (errors.length) {
			throw new AggregateError(errors, 'Video page transition failed.');
		}
	}
}

function hide(): void {
	away = true;
	update();
}

function show(): void {
	away = false;
	update();
}

export function observeVideoPage(change: (hidden: boolean) => void): () => void {
	if (!observers.size) {
		hidden = document.hidden;
		document.addEventListener('visibilitychange', update);
		window.addEventListener('pagehide', hide);
		window.addEventListener('pageshow', show);
	}
	observers.add(change);
	change(hidden);
	return () => {
		if (observers.delete(change) && !observers.size) {
			document.removeEventListener('visibilitychange', update);
			window.removeEventListener('pagehide', hide);
			window.removeEventListener('pageshow', show);
			away = false;
		}
	};
}
