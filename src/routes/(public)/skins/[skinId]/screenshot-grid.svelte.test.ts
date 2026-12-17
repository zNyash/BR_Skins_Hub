import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import ScreenshotGrid from "./screenshot-grid.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const gif = (n: number) => `data:image/gif;base64,R0lGODlhAQABAAAAACw=#${n}`;
const images = [gif(1), gif(2), gif(3)];

describe("ScreenshotGrid", () => {
	it("opens the viewer on the tile clicked", async () => {
		const onopen = vi.fn();
		render(ScreenshotGrid, { images, onopen });
		expect(page.getByRole("button").elements()).toHaveLength(3);
		await page.getByRole("button", { name: "View preview 2 full size" }).click();
		expect(onopen).toHaveBeenCalledWith(1, expect.any(HTMLButtonElement));
	});

	it("hands back a tile for focus", async () => {
		const { component } = render(ScreenshotGrid, { images, onopen: () => {} });
		expect(component.tile(2)).toBe(
			page.getByRole("button", { name: "View preview 3 full size" }).element()
		);
	});

	it("shows no grid for one image or none", async () => {
		render(ScreenshotGrid, { images: [gif(1)], onopen: () => {} });
		expect(page.getByRole("button").elements()).toHaveLength(0);
		render(ScreenshotGrid, { images: [], onopen: () => {} });
		expect(page.getByRole("button").elements()).toHaveLength(0);
	});
});
