import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { beforeAll, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import ScreenshotGrid from "./screenshot-grid.svelte";
// The row hides folded tiles with Tailwind classes, so the test needs the real stylesheet.
import "../../../layout.css";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const gif = (n: number) => `data:image/gif;base64,R0lGODlhAQABAAAAACw=#${n}`;
const images = (count: number) => Array.from({ length: count }, (_, i) => gif(i + 1));
const visible = () =>
	page
		.getByRole("button")
		.elements()
		.filter((el) => el.checkVisibility());

// The desktop row: 4 columns from lg.
beforeAll(() => page.viewport(1280, 800));

describe("ScreenshotGrid", () => {
	it("leaves the main image out", async () => {
		expect(window.innerWidth).toBeGreaterThanOrEqual(1024);
		const onopen = vi.fn();
		render(ScreenshotGrid, { images: images(4), main: 0, onopen });
		expect(visible()).toHaveLength(3);
		await page.getByRole("button", { name: "View preview 2 full size" }).click();
		expect(onopen).toHaveBeenCalledWith(1, expect.any(HTMLButtonElement));
	});

	it("folds the rest into +N", async () => {
		const onopen = vi.fn();
		render(ScreenshotGrid, { images: images(6), main: 0, onopen });
		const tiles = visible();
		expect(tiles).toHaveLength(4);
		expect(tiles[3].textContent).toContain("+2");
		(tiles[3] as HTMLButtonElement).click();
		expect(onopen).toHaveBeenCalledWith(4, expect.any(HTMLButtonElement));
	});

	it("hands back the +N tile for a folded image", async () => {
		const { component } = render(ScreenshotGrid, { images: images(6), main: 0, onopen: () => {} });
		const tiles = visible();
		expect(component.tile(5)).toBe(tiles[3]);
		expect(component.tile(1)).toBe(tiles[0]);
		expect(component.tile(0)).toBeUndefined();
	});

	it("keeps a lone image tile-sized instead of stretching it across the row", async () => {
		render(ScreenshotGrid, { images: images(2), main: 0, onopen: () => {} });
		const img = visible()[0].querySelector("img");
		expect(img?.getAttribute("sizes")).toBe(
			"(min-width: 1024px) 260px, (min-width: 640px) 33vw, 50vw"
		);
	});

	it("shows no row for one image", async () => {
		render(ScreenshotGrid, { images: images(1), main: 0, onopen: () => {} });
		expect(page.getByRole("button").elements()).toHaveLength(0);
	});
});
