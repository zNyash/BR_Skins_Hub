import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import appHtml from "../app.html?raw";
import { followMotionChoice, motionChoice, MOTION_KEY } from "./motion-choice.svelte";

const isReduced = () => document.documentElement.hasAttribute("data-reduced-motion");
let stop: (() => void) | undefined;

function systemAsks(reduced: boolean) {
	vi.spyOn(window, "matchMedia").mockReturnValue(
		Object.assign(new EventTarget(), { matches: reduced }) as MediaQueryList
	);
}

beforeEach(() => localStorage.clear());
afterEach(() => {
	stop?.();
	stop = undefined;
	vi.restoreAllMocks();
	localStorage.clear();
	document.documentElement.removeAttribute("data-reduced-motion");
});

const CASES = [
	{ saved: null, system: false, reduced: false },
	{ saved: null, system: true, reduced: true },
	{ saved: "system", system: true, reduced: true },
	{ saved: "reduced", system: false, reduced: true },
	{ saved: "full", system: true, reduced: false },
	{ saved: "garbage", system: true, reduced: true }
];

// The first paint and the running page must agree, or things would start moving after load.
describe.each(CASES)("saved $saved, system reduced $system", ({ saved, system, reduced }) => {
	beforeEach(() => {
		systemAsks(system);
		if (saved) localStorage.setItem(MOTION_KEY, saved);
	});

	test("the script in app.html", () => {
		const script = appHtml.match(/<script>([\s\S]*?)<\/script>/)![1];
		new Function(script)();
		expect(isReduced()).toBe(reduced);
	});

	test("the page once it runs", () => {
		stop = followMotionChoice();
		expect(isReduced()).toBe(reduced);
	});
});

test("picking applies at once and is remembered", () => {
	systemAsks(true);
	stop = followMotionChoice();
	motionChoice.value = "full";
	expect(isReduced()).toBe(false);
	expect(localStorage.getItem(MOTION_KEY)).toBe("full");
	motionChoice.value = "system";
	expect(isReduced()).toBe(true);
});

test("a pick in another tab shows up here", () => {
	systemAsks(false);
	stop = followMotionChoice();
	localStorage.setItem(MOTION_KEY, "reduced");
	window.dispatchEvent(new StorageEvent("storage", { key: MOTION_KEY }));
	expect(motionChoice.value).toBe("reduced");
	expect(isReduced()).toBe(true);
});

test("with storage blocked, a pick still works on this page", () => {
	systemAsks(false);
	vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
		throw new Error("blocked");
	});
	vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
		throw new Error("blocked");
	});
	stop = followMotionChoice();
	motionChoice.value = "reduced";
	expect(motionChoice.value).toBe("reduced");
	expect(isReduced()).toBe(true);
});
