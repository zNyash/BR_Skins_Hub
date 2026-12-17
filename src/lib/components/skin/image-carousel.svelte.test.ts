import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { hashFromRgba } from "$lib/thumbhash";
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
	sources: [{ url: "" }],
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
});

const flat = (r: number, g: number, b: number) => {
	const rgba = new Uint8Array(16 * 9 * 4);
	for (let i = 0; i < 16 * 9; i++) rgba.set([r, g, b, 255], i * 4);
	return hashFromRgba(16, 9, rgba);
};

const withImages = (over: Partial<Doc<"skins">> = {}) =>
	({
		_id: "s1",
		_creationTime: 0,
		name: "Skin one",
		sources: [{ url: "" }],
		preview_images: ["https://4z8saciasg.ufs.sh/f/a", "https://4z8saciasg.ufs.sh/f/b"],
		...over
	}) as Doc<"skins">;

const images = (container: HTMLElement) => [...container.querySelectorAll("img")];

describe("ImageCarousel placeholders", () => {
	it("puts the first image's placeholder behind it on the first render", () => {
		const { container } = render(ImageCarousel, {
			skin: withImages({ preview_hashes: [flat(200, 40, 90), flat(20, 40, 200)] })
		});
		const [first, second] = images(container);
		expect(first.style.backgroundImage).toMatch(/^url\("data:image\/png;base64,/);
		// Not looked at yet: no image and no placeholder.
		expect(second.getAttribute("src")).toBeNull();
		expect(second.style.backgroundImage).toBe("");
	});
});
