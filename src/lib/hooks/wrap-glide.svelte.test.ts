import { afterEach, expect, test, vi } from "vitest";
import { wrapGlide } from "./wrap-glide";

let stop: (() => void) | undefined;

afterEach(() => {
	stop?.();
	vi.restoreAllMocks();
	document.documentElement.removeAttribute("data-reduced-motion");
	document.body.replaceChildren();
	document.body.removeAttribute("style");
});

const frames = async (count: number) => {
	for (let i = 0; i < count; i++) await new Promise((resolve) => requestAnimationFrame(resolve));
};

// A 200px side block, then the block that wraps under it once the row is narrower than 500px.
async function mountRow() {
	document.body.style.margin = "0";
	const row = document.createElement("div");
	row.style.cssText = "display:flex; flex-wrap:wrap; width:600px";
	row.innerHTML = `<div style="flex:1 0 200px; height:80px"></div>
		<div style="flex:999 1 300px; height:200px"></div>`;
	document.body.append(row);
	const block = row.lastElementChild as HTMLElement;
	stop = wrapGlide(block);
	await frames(3);
	return { row, block };
}

test("wrapping under its neighbour starts from the old place", async () => {
	const { row, block } = await mountRow();
	row.style.width = "400px";
	await vi.waitFor(() => expect(block.getAnimations()).toHaveLength(1));

	const effect = block.getAnimations()[0].effect as KeyframeEffect;
	const [x, y] = effect.getKeyframes()[0].translate!.toString().split(" ").map(parseFloat);
	expect(x).toBeCloseTo(200, -1);
	expect(y).toBe(-80);
});

test("a resize without wrapping moves nothing", async () => {
	const { row, block } = await mountRow();
	row.style.width = "560px";
	await frames(4);
	expect(block.getAnimations()).toEqual([]);
});

test("reduced motion moves nothing", async () => {
	const { row, block } = await mountRow();
	document.documentElement.setAttribute("data-reduced-motion", "");
	row.style.width = "400px";
	await frames(4);
	expect(block.getAnimations()).toEqual([]);
});
