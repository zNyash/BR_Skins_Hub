import { afterEach, expect, test } from "vitest";
import { trackNearScreen } from "./near-screen.svelte";

let cleanups: (() => void)[] = [];

afterEach(() => {
	for (const cleanup of cleanups) cleanup();
	cleanups = [];
	document.body.replaceChildren();
	scrollTo(0, 0);
});

function addRow(near: ReturnType<typeof trackNearScreen>, id: string, top: number) {
	const row = document.createElement("div");
	row.style.cssText = `position:absolute; top:${top}px; height:56px; width:100px`;
	document.body.append(row);
	const stop = near.watch(id)(row);
	cleanups.push(stop);
	return stop;
}

test("only rows on screen or within the margin are near", async () => {
	const near = trackNearScreen(400);
	addRow(near, "on screen", 0);
	addRow(near, "inside the margin", innerHeight + 390);
	addRow(near, "past the margin", innerHeight + 410);

	await expect.poll(() => near.has("on screen")).toBe(true);
	expect(near.has("inside the margin")).toBe(true);
	expect(near.has("past the margin")).toBe(false);
});

test("scrolling swaps which rows are near", async () => {
	const near = trackNearScreen(400);
	addRow(near, "top", 0);
	addRow(near, "far", 5000);
	await expect.poll(() => near.has("top")).toBe(true);

	scrollTo(0, 5000);
	await expect.poll(() => near.has("far")).toBe(true);
	expect(near.has("top")).toBe(false);
});

test("a row that leaves the page stays near, so Back finds it drawn", async () => {
	const near = trackNearScreen(400);
	const stop = addRow(near, "clicked", 0);
	await expect.poll(() => near.has("clicked")).toBe(true);

	stop();
	document.body.replaceChildren();
	await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
	expect(near.has("clicked")).toBe(true);
});
