import { describe, expect, it } from "vitest";
import { ogPalette } from "$lib/theme-color";
import { renderPng } from "./render";
import { siteCard } from "./site-card";

describe("renderPng", () => {
	it("draws a 1200×630 PNG", async () => {
		const png = await renderPng(siteCard(ogPalette(null)));
		expect([...png.slice(0, 4)]).toEqual([0x89, 0x50, 0x4e, 0x47]);
		const view = new DataView(png.buffer, png.byteOffset);
		expect(view.getUint32(16)).toBe(1200);
		expect(view.getUint32(20)).toBe(630);
	});
});
