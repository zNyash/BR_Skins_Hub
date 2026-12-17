import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HoverIntent } from "./hover-intent";

let changes: boolean[];
let intent: HoverIntent;

beforeEach(() => {
	vi.useFakeTimers();
	changes = [];
	intent = new HoverIntent((open) => changes.push(open));
});

afterEach(() => {
	vi.useRealTimers();
});

describe("HoverIntent", () => {
	it("opens after the pointer rests 120ms, not before", () => {
		intent.move();
		vi.advanceTimersByTime(119);
		expect(intent.open).toBe(false);
		vi.advanceTimersByTime(1);
		expect(intent.open).toBe(true);
	});

	it("closes 200ms after the pointer leaves", () => {
		intent.move();
		vi.advanceTimersByTime(120);
		intent.leave();
		vi.advanceTimersByTime(199);
		expect(intent.open).toBe(true);
		vi.advanceTimersByTime(1);
		expect(intent.open).toBe(false);
	});

	it("stays open when the pointer comes back before the close", () => {
		intent.move();
		vi.advanceTimersByTime(120);
		intent.leave();
		vi.advanceTimersByTime(100);
		intent.move();
		vi.advanceTimersByTime(500);
		expect(intent.open).toBe(true);
	});

	it("never opens on a quick pass", () => {
		intent.move();
		vi.advanceTimersByTime(60);
		intent.leave();
		vi.advanceTimersByTime(500);
		expect(changes).toEqual([]);
	});

	it("stays open while held, then closes once released if the pointer is gone", () => {
		intent.move();
		vi.advanceTimersByTime(120);
		intent.hold(true);
		intent.leave();
		vi.advanceTimersByTime(500);
		expect(intent.open).toBe(true);
		intent.hold(false);
		vi.advanceTimersByTime(200);
		expect(intent.open).toBe(false);
	});

	it("opens at once on focus and closes at once when focus leaves", () => {
		intent.focus(true);
		expect(intent.open).toBe(true);
		intent.focus(false);
		expect(intent.open).toBe(false);
	});

	it("grows at once from a tap and folds when the pointer leaves", () => {
		intent.grow();
		expect(intent.open).toBe(true);
		intent.leave();
		vi.advanceTimersByTime(200);
		expect(intent.open).toBe(false);
	});

	it("reports each change once", () => {
		intent.move();
		vi.advanceTimersByTime(120);
		intent.move();
		vi.advanceTimersByTime(500);
		intent.leave();
		vi.advanceTimersByTime(200);
		expect(changes).toEqual([true, false]);
	});
});
