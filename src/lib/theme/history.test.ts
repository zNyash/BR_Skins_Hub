import { describe, expect, it } from "vitest";
import { createHistory } from "./history";

describe("createHistory", () => {
	it("undoes back to the start", () => {
		const h = createHistory({ n: 0 });
		for (const n of [1, 2, 3]) h.commit({ n });
		expect(h.atStart).toBe(false);
		h.undo();
		h.undo();
		expect(h.undo()).toEqual({ n: 0 });
		expect(h.atStart).toBe(true);
		expect(h.canUndo).toBe(false);
	});

	it("merges a drag into one step, and endGroup splits two drags", () => {
		const h = createHistory({ n: 0 });
		for (const n of [1, 2, 3, 4, 5]) h.commit({ n }, "drag");
		expect(h.undo()).toEqual({ n: 0 });
		h.redo();
		h.endGroup();
		h.commit({ n: 9 }, "drag");
		expect(h.undo()).toEqual({ n: 5 });
	});

	it("drops redo after a new commit", () => {
		const h = createHistory({ n: 0 });
		h.commit({ n: 1 });
		h.undo();
		h.commit({ n: 2 });
		expect(h.canRedo).toBe(false);
	});

	it("keeps the last 100 steps", () => {
		const h = createHistory({ n: 0 });
		for (let n = 1; n <= 101; n++) h.commit({ n });
		let undos = 0;
		while (h.canUndo) {
			h.undo();
			undos++;
		}
		expect(undos).toBe(100);
		expect(h.current).toEqual({ n: 1 });
	});

	it("counts a value equal to the start as the start", () => {
		const h = createHistory({ n: 0, s: "a" });
		h.commit({ n: 1, s: "a" });
		h.commit({ n: 0, s: "a" });
		expect(h.atStart).toBe(true);
	});

	it("restores a replaced state exactly", () => {
		const before = { theme: { a: [1, 2] }, hue: 10 };
		const h = createHistory(before);
		h.commit({ theme: { a: [9] }, hue: 200 });
		expect(h.undo()).toEqual(before);
	});
});
