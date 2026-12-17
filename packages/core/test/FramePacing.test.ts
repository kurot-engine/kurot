import { afterEach, describe, expect, it, vi } from 'vitest';
import { Stage } from '../src/kurot/display/Stage.js';
import { Event } from '../src/kurot/events/Event.js';
import { START_TIME, SystemTicker } from '../src/kurot/player/SystemTicker.js';

function fixture(rate: number) {
	let elapsed = 0;
	vi.spyOn(Date, 'now').mockImplementation(() => START_TIME + elapsed);
	const system = new SystemTicker();
	system.setFrameRate(rate);
	const frames: number[] = [];
	const requests: number[] = [];
	system.addPlayer({
		render(scheduled) {
			(scheduled ? frames : requests).push(elapsed);
		},
	});
	const at = (ms: number, force = false): void => {
		elapsed = ms;
		system.update(force);
	};
	return { system, frames, requests, at };
}

afterEach(() => {
	vi.restoreAllMocks();
});

describe('foreground frame pacing', () => {
	it.each([60, 90, 120, 144])('paces scheduled frames independently of a %i Hz host', hz => {
		for (const rate of [24, 30, 45, 60, 120]) {
			const { system, at, frames } = fixture(rate);
			const stage = new Stage();
			let enters = 0;
			let ticks = 0;
			const enter = (): void => {
				enters++;
			};
			stage.addEventListener(Event.ENTER_FRAME, enter);
			system.startTick(() => {
				ticks++;
				return false;
			});
			try {
				for (let i = 1; i <= 10 * hz; i++) {
					at(Math.round((1000 * i) / hz));
				}
				expect(system.frameRate).toBe(rate);
				expect(ticks).toBe(10 * hz);
				expect(frames).toHaveLength(10 * Math.min(rate, 60));
				expect(enters).toBe(frames.length);
				if (hz % rate === 0 && rate <= 60) {
					expect(frames.every((ms, i) => Math.abs(ms - ((i + 1) * 1000) / rate) < 1)).toBe(true);
				}
			} finally {
				stage.removeEventListener(Event.ENTER_FRAME, enter);
			}
		}
	});

	it('keeps explicit renders between frames and starts a new interval after forcing a frame', () => {
		const { system, at, frames, requests } = fixture(60);
		system.startTick(time => time === 8 || time === 25);
		for (const time of [0, 8, 17, 25, 33]) {
			at(time);
		}
		at(35, true);
		at(50);
		at(52);
		expect(requests).toEqual([8, 25]);
		expect(frames).toEqual([17, 33, 35, 52]);
	});

	it('keeps fractional time across refresh-rate changes and repeated timestamps', () => {
		const { frames, at } = fixture(30);
		let base = 0;
		for (const hz of [120, 90, 60, 144]) {
			for (let i = 1; i <= hz; i++) {
				const time = base + Math.round((i * 1000) / hz);
				at(time);
				at(time);
			}
			base += 1000;
			expect(frames).toHaveLength((base * 30) / 1000);
		}
	});

	it('drops missed frames after stalls, rebases a backward clock and respects rate changes', () => {
		const { system, at, frames } = fixture(60);
		for (const time of [17, 10000, 10000, 10008, 10017, 100, 108, 117]) {
			at(time);
		}
		expect(frames).toEqual([17, 10000, 10017, 117]);
		at(125);
		system.setFrameRate(30);
		at(150);
		at(158);
		expect(frames.slice(4)).toEqual([158]);
	});

	it('discards partial intervals across pause, hidden time and scheduler restarts', () => {
		const { system, at, frames } = fixture(60);
		vi.spyOn(globalThis, 'requestAnimationFrame').mockReturnValue(1);
		vi.spyOn(globalThis, 'cancelAnimationFrame').mockImplementation(() => {});
		try {
			system.start();
			at(10);
			system.pause();
			at(500);
			system.resume();
			at(508);
			at(517);
			system.setPageHidden(true);
			at(900);
			system.setPageHidden(false);
			at(908);
			at(917);
			at(927);
			system.stop();
			system.start();
			at(935);
			at(944);
			expect(frames).toEqual([517, 917, 944]);
		} finally {
			system.stop();
		}
	});
});
