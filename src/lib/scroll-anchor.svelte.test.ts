import { afterEach, describe, expect, it } from "vitest";
import { keepInPlace, topmostCard } from "./scroll-anchor";

afterEach(() => {
	document.body.innerHTML = "";
	window.scrollTo({ top: 0, behavior: "instant" });
});

function cards() {
	// Like the Setup board: the browser's own scroll anchoring is off, so only keepInPlace moves it.
	document.documentElement.style.overflowAnchor = "none";
	document.body.innerHTML = `
		<div data-card="a" style="height:100px"></div>
		<div data-card="b" style="height:100px"></div>
		<div style="height:3000px"></div>`;
	return {
		a: document.querySelector<HTMLElement>('[data-card="a"]')!,
		b: document.querySelector<HTMLElement>('[data-card="b"]')!
	};
}

describe("keepInPlace", () => {
	it("keeps the card that was on top in place when the one above it grows", async () => {
		const { a, b } = cards();
		window.scrollTo({ top: b.offsetTop + 10, behavior: "instant" });
		expect(topmostCard()).toBe(b);
		const screenTop = b.getBoundingClientRect().top;
		await keepInPlace(topmostCard, () => (a.style.height = "600px"));
		expect(Math.round(b.getBoundingClientRect().top)).toBe(Math.round(screenTop));
	});
});
