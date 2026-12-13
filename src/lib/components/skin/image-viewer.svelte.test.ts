import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import "../../../routes/layout.css";
import { createRawSnippet } from "svelte";
import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import ImageViewer from "./image-viewer.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

// Tiny inline images, so nothing is fetched.
const img = (n: number) =>
	`data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="16" height="9"><text y="8">${n}</text></svg>`)}`;
const skin = (count: number) => ({
	name: "Test skin",
	author: "nyash",
	preview_images: Array.from({ length: count }, (_, i) => img(i + 1))
});

describe("ImageViewer", () => {
	it("opens on the chosen image and moves with keys, arrows and thumbnails", async () => {
		render(ImageViewer, { open: true, index: 3, skin: skin(6) });
		await expect.element(page.getByText("4 / 6")).toBeVisible();
		await expect
			.element(page.getByRole("button", { name: "Preview 4" }))
			.toHaveAttribute("aria-current", "true");

		await userEvent.keyboard("{ArrowRight}");
		await expect.element(page.getByText("5 / 6")).toBeVisible();

		await page.getByRole("button", { name: "Next image" }).click();
		await page.getByRole("button", { name: "Next image" }).click();
		await expect.element(page.getByText("1 / 6")).toBeVisible();

		await page.getByRole("button", { name: "Preview 2" }).click();
		await expect.element(page.getByText("2 / 6")).toBeVisible();
	});

	it("moves focus along the thumbnail strip with the arrow keys", async () => {
		render(ImageViewer, { open: true, index: 0, skin: skin(3) });
		const first = page.getByRole("button", { name: "Preview 1" });
		await expect.element(first).toHaveAttribute("tabindex", "0");
		(first.element() as HTMLElement).focus();
		await userEvent.keyboard("{ArrowRight}");
		const second = page.getByRole("button", { name: "Preview 2" });
		await vi.waitFor(() => expect(document.activeElement).toBe(second.element()));
		await expect.element(first).toHaveAttribute("tabindex", "-1");
	});

	it("stays open when a click lands on an image that hasn't loaded", async () => {
		// A URL that never answers, so the image stays unloaded (and sizeless).
		const slow = { ...skin(1), preview_images: ["http://127.0.0.1:9/never.png"] };
		render(ImageViewer, { open: true, index: 0, skin: slow });
		await expect.element(page.getByText("Test skin")).toBeVisible();
		document.querySelector<HTMLElement>("[role=dialog] .snap-start")!.click();
		await new Promise((r) => setTimeout(r, 100));
		await expect.element(page.getByRole("dialog")).toBeInTheDocument();
	});

	it("never moves the strip on its own while a swipe rests between images", async () => {
		render(ImageViewer, { open: true, index: 0, skin: skin(6) });
		await expect.element(page.getByText("1 / 6")).toBeVisible();
		const strip = document.querySelector<HTMLElement>("[role=dialog] .snap-x")!;
		// A finger holding the strip past the middle of image 2: no snapping while it's down.
		strip.style.scrollSnapType = "none";
		const scrollTo = vi.spyOn(strip, "scrollTo");
		strip.scrollLeft = strip.clientWidth * 0.6;
		await new Promise((r) => setTimeout(r, 250));
		expect(scrollTo).not.toHaveBeenCalled();
	});

	it("opens with focus on Close, not on the download link", async () => {
		const download = createRawSnippet(() => ({ render: () => `<a href="#dl">Download .osk</a>` }));
		render(ImageViewer, { open: true, index: 0, skin: skin(2), download });
		await expect.element(page.getByRole("link", { name: "Download .osk" })).toBeVisible();
		const close = page.getByRole("button", { name: "Close" });
		await expect.element(close).toBeVisible();
		await vi.waitFor(() => expect(document.activeElement).toBe(close.element()));
	});

	it("gives focus back to the image that opened it", async () => {
		const opener = document.createElement("button");
		document.body.append(opener);
		render(ImageViewer, { open: true, index: 0, skin: skin(2), opener });
		await page.getByRole("button", { name: "Close" }).click();
		await vi.waitFor(() => expect(document.activeElement).toBe(opener));
		opener.remove();
	});

	it("closes on a click in the empty parts of the top bar and the thumbnail strip", async () => {
		for (const area of ["header", "[data-viewer-thumbs]"]) {
			render(ImageViewer, { open: true, index: 0, skin: skin(3) });
			await expect.element(page.getByText("1 / 3")).toBeVisible();
			document.querySelector<HTMLElement>(`[role=dialog] ${area}`)!.click();
			await expect.element(page.getByText("1 / 3")).not.toBeInTheDocument();
		}
	});

	it("shows only the image for a skin with one preview", async () => {
		render(ImageViewer, { open: true, index: 0, skin: skin(1) });
		await expect.element(page.getByText("Test skin")).toBeVisible();
		await expect.element(page.getByRole("button", { name: "Next image" })).not.toBeInTheDocument();
		await expect.element(page.getByRole("button", { name: "Preview 1" })).not.toBeInTheDocument();
		await expect.element(page.getByText("1 / 1")).not.toBeInTheDocument();
	});
});
