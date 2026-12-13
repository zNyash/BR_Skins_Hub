import { afterEach, describe, expect, it } from "vitest";
import { startMorph } from "./morph";

const url = (path: string) => new URL(path, "http://x");
const toProfile = [url("/"), url("/player/1")] as const;

const scope = (osuId: number, style = "") =>
	`<div data-morph-player="${osuId}" style="${style}"><span data-morph="name">name</span></div>`;

const marked = () =>
	[...document.querySelectorAll<HTMLElement>("[data-morphing]")].map(
		(el) => el.dataset.morphPlayer
	);

afterEach(() => {
	document.body.innerHTML = "";
});

describe("startMorph", () => {
	it("marks only the player's scope on the old page", () => {
		document.body.innerHTML = scope(1) + scope(2);
		expect(startMorph(...toProfile)).not.toBeNull();
		expect(marked()).toEqual(["1"]);
	});

	it("moves the mark to the new page, then clears it", () => {
		document.body.innerHTML = scope(1);
		const old = document.querySelector("[data-morph-player]")!;
		const morph = startMorph(...toProfile)!;
		document.body.innerHTML = scope(1);
		morph.markNew();
		expect(old.hasAttribute("data-morphing")).toBe(false);
		expect(marked()).toEqual(["1"]);
		morph.clear();
		expect(marked()).toEqual([]);
	});

	it("an interrupted morph's cleanup leaves the next one's mark alone (Back mid-morph)", () => {
		document.body.innerHTML = scope(1);
		const first = startMorph(...toProfile)!;
		first.markNew();
		// Back before the first transition ends: it marks the same scope again.
		const back = startMorph(url("/player/1"), url("/"))!;
		first.clear();
		expect(marked()).toEqual(["1"]);
		back.clear();
		expect(marked()).toEqual([]);
	});

	it("leaves the new page unmarked when its side is off screen", () => {
		document.body.innerHTML = scope(1);
		const morph = startMorph(...toProfile)!;
		document.body.innerHTML = scope(1, "position:absolute; top:5000px");
		morph.markNew();
		expect(marked()).toEqual([]);
	});

	it("returns null when the old side is off screen", () => {
		document.body.innerHTML = scope(1, "position:absolute; top:5000px");
		expect(startMorph(...toProfile)).toBeNull();
		expect(marked()).toEqual([]);
	});

	it("returns null when the player isn't on the page", () => {
		document.body.innerHTML = scope(2);
		expect(startMorph(...toProfile)).toBeNull();
		expect(marked()).toEqual([]);
	});

	it("returns null when the navigation doesn't morph", () => {
		document.body.innerHTML = scope(1);
		expect(startMorph(url("/skins"), url("/player/1"))).toBeNull();
		expect(marked()).toEqual([]);
	});
});
