import { afterEach, describe, expect, it } from "vitest";
import { nameMorphParts } from "./morph";

const scope = (osuId: number, parts: string[], style = "") =>
	`<div data-morph-player="${osuId}" style="${style}">${parts
		.map((part) => `<span data-morph="${part}">${part}</span>`)
		.join("")}</div>`;

const names = (osuId: number) =>
	[...document.querySelectorAll(`[data-morph-player="${osuId}"] [data-morph]`)].map(
		(el) => (el as HTMLElement).style.viewTransitionName
	);

afterEach(() => {
	document.body.innerHTML = "";
});

describe("nameMorphParts", () => {
	it("names every part inside the player's scope", () => {
		document.body.innerHTML =
			scope(1, ["avatar", "name", "cover"]) + scope(2, ["avatar", "name", "cover"]);
		expect(nameMorphParts(document, 1)).not.toBeNull();
		expect(names(1)).toEqual(["player-avatar", "player-name", "player-cover"]);
		expect(names(2)).toEqual(["", "", ""]);
	});

	it("skips a missing part", () => {
		document.body.innerHTML = scope(1, ["avatar", "name"]);
		expect(nameMorphParts(document, 1)).not.toBeNull();
		expect(names(1)).toEqual(["player-avatar", "player-name"]);
	});

	it("returns null when the scope is off screen", () => {
		document.body.innerHTML = scope(1, ["avatar", "name"], "position:absolute; top:5000px");
		expect(nameMorphParts(document, 1)).toBeNull();
		expect(names(1)).toEqual(["", ""]);
	});

	it("returns null when the player isn't on the page", () => {
		document.body.innerHTML = scope(2, ["avatar"]);
		expect(nameMorphParts(document, 1)).toBeNull();
		expect(names(2)).toEqual([""]);
	});

	it("the returned function clears every name", () => {
		document.body.innerHTML = scope(1, ["avatar", "name", "cover"]);
		nameMorphParts(document, 1)?.();
		expect(names(1)).toEqual(["", "", ""]);
	});
});
