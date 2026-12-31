import { afterEach, expect, test, vi } from "vitest";
import { page } from "vitest/browser";
import { columnGlide } from "./column-glide";

let stop: (() => void) | undefined;

afterEach(() => {
	stop?.();
	stop = undefined;
	vi.restoreAllMocks();
	document.documentElement.removeAttribute("data-reduced-motion");
	document.body.replaceChildren();
	scrollTo(0, 0);
});

const frames = async (count: number) => {
	for (let i = 0; i < count; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
};

async function mountGrid(columns: number, rows = 6) {
	const grid = document.createElement("div");
	grid.style.cssText = "position:absolute; top:0; left:0; display:grid; gap:10px; width:310px";
	setColumns(grid, columns);
	for (let i = 0; i < rows; i++) {
		const row = document.createElement("div");
		row.style.height = "50px";
		grid.append(row);
	}
	document.body.append(grid);
	stop = columnGlide(grid);
	await frames(3);
	return grid;
}

function setColumns(grid: HTMLElement, columns: number) {
	grid.style.gridTemplateColumns = `repeat(${columns}, minmax(0, 1fr))`;
}

const glideOf = (row: Element) => row.getAnimations()[0]?.effect as KeyframeEffect | undefined;
const startOf = (row: Element) => glideOf(row)?.getKeyframes()[0].translate;

test("a row that changes column starts from its old place", async () => {
	const grid = await mountGrid(3);
	setColumns(grid, 2);
	grid.style.width = "290px";
	await vi.waitFor(() => expect(startOf(grid.children[2])).toBeDefined());

	// Third column of the first line (2 × 106.67px) to the first column of the second line (60px).
	const [x, y] = startOf(grid.children[2])!.toString().split(" ").map(parseFloat);
	expect(x).toBeCloseTo(213.33, 0);
	expect(y).toBeCloseTo(-60, 0);
	// The first row didn't move.
	expect(glideOf(grid.children[0])).toBeUndefined();
});

test("a resize that keeps the columns moves nothing", async () => {
	const grid = await mountGrid(3);
	grid.style.width = "290px";
	await frames(4);
	expect([...grid.children].flatMap((row) => row.getAnimations())).toEqual([]);
});

test("changing back halfway continues from where the row is", async () => {
	const grid = await mountGrid(3);
	const row = grid.children[2];
	setColumns(grid, 2);
	grid.style.width = "290px";
	await vi.waitFor(() => expect(glideOf(row)).toBeDefined());
	const first = row.getAnimations()[0];
	first.pause();
	first.currentTime = 80;
	const before = row.getBoundingClientRect();

	setColumns(grid, 3);
	grid.style.width = "310px";
	await vi.waitFor(() => expect(row.getAnimations()[0]).not.toBe(first));
	expect(row.getAnimations()).toHaveLength(1);
	const second = row.getAnimations()[0];
	second.pause();
	second.currentTime = 0;
	const after = row.getBoundingClientRect();
	expect(after.left).toBeCloseTo(before.left, 0);
	expect(after.top).toBeCloseTo(before.top, 0);
});

test("rows off screen before and after don't animate", async () => {
	const grid = await mountGrid(3, 300);
	setColumns(grid, 2);
	grid.style.width = "290px";
	await vi.waitFor(() => expect(glideOf(grid.children[2])).toBeDefined());
	expect(glideOf(grid.children[299])).toBeUndefined();
});

test("reduced motion moves nothing", async () => {
	const grid = await mountGrid(3);
	document.documentElement.setAttribute("data-reduced-motion", "");
	setColumns(grid, 2);
	grid.style.width = "290px";
	await frames(4);
	expect([...grid.children].flatMap((row) => row.getAnimations())).toEqual([]);
});

// Resizes the real viewport, because the browser only corrects or clamps the scroll itself then.
test("scrolled down, the first row on screen stays put when the columns change", async () => {
	const style = document.createElement("style");
	style.textContent = `
		body { margin: 0 }
		.grid { display: grid; gap: 10px; grid-template-columns: minmax(0, 1fr) }
		.grid > div { height: 50px }
		@media (width >= 500px) { .grid { grid-template-columns: repeat(2, minmax(0, 1fr)) } }
		@media (width >= 700px) { .grid { grid-template-columns: repeat(3, minmax(0, 1fr)) } }`;
	const grid = document.createElement("div");
	grid.className = "grid";
	for (let i = 0; i < 120; i++) grid.append(document.createElement("div"));
	await page.viewport(800, 600);
	document.body.append(style, grid);
	stop = columnGlide(grid);
	await frames(3);
	scrollTo(0, 1200);
	await frames(3);
	// Line 20 is at the top of the screen, so row 60 is its first.
	const row = grid.children[60];
	expect(row.getBoundingClientRect().top).toBe(0);

	for (const width of [600, 400, 600, 800, 400, 800]) {
		await page.viewport(width, 600);
		await frames(4);
		for (const animation of document.getAnimations()) animation.finish();
		expect(Math.round(row.getBoundingClientRect().top), `at ${width}px`).toBe(0);
	}
	expect(scrollY).toBe(1200);
});
