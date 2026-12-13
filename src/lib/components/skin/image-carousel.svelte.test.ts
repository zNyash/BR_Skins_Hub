import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { Doc } from "$convex/_generated/dataModel";
import ImageCarousel from "./image-carousel.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const skin = {
	_id: "s1",
	_creationTime: 0,
	name: "Skin",
	download_url: "",
	download_count: 0,
	preview_images: [
		"data:image/gif;base64,R0lGODlhAQABAAAAACw=",
		"data:image/gif;base64,R0lGODlhAQABAAAAACwA"
	]
} as unknown as Doc<"skins">;

describe("ImageCarousel", () => {
	it("opens the viewer on the image clicked", async () => {
		const onopen = vi.fn();
		render(ImageCarousel, { skin, linked: false, onopen });
		await page.getByRole("button", { name: "View preview 2 full size" }).click({ force: true });
		expect(onopen).toHaveBeenCalledWith(1, expect.any(HTMLButtonElement));
	});

	it("keeps the arrows in the tab order on the skin page", async () => {
		render(ImageCarousel, { skin, linked: false });
		const next = page.getByRole("button", { name: "Next preview" });
		await expect.element(next).toBeInTheDocument();
		expect(next.element().getAttribute("tabindex")).toBeNull();
	});

	it("has no arrows or position thumb for a single preview", async () => {
		const single = { ...skin, preview_images: [skin.preview_images[0]] } as Doc<"skins">;
		render(ImageCarousel, { skin: single, linked: false });
		await expect.element(page.getByRole("img")).toBeInTheDocument();
		expect(page.getByRole("button", { name: "Next preview" }).query()).toBeNull();
	});
});
