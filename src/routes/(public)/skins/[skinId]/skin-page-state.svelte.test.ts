import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import SkinPage from "./+page.svelte";
import "../../../layout.css";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const gif = "data:image/gif;base64,R0lGODlhAQABAAAAACw=";
/** A fresh object each time, as a reload gives. */
const data = (id: string, download_count = 5) => ({
	user: null,
	more_from: [],
	skin: {
		_id: id,
		_creationTime: 0,
		name: "Skin",
		download_count,
		preview_images: [gif],
		author_parts: [],
		players: [],
		sources: [{ url: "#download", name: "Google Drive", in_place: true }]
	}
});
const render_ = () => render(SkinPage, { data: data("a") } as never);

afterEach(() => vi.unstubAllGlobals());

const downloads = () => page.getByRole("definition").first();

describe("skin page", () => {
	it("keeps the visitor's own download counted over a reload of the same skin", async () => {
		vi.stubGlobal("fetch", async () => Response.json({ counted: true }));
		const view = await render_();
		await page.getByRole("link", { name: "Download .osk" }).click();
		await expect.element(downloads()).toHaveTextContent("6");

		// The cached count doesn't have the click yet.
		await view.rerender({ data: data("a") } as never);
		await expect.element(downloads()).toHaveTextContent("6");
		// Now it does: it must not be added twice.
		await view.rerender({ data: data("a", 6) } as never);
		await expect.element(downloads()).toHaveTextContent("6");

		await view.rerender({ data: data("b") } as never);
		await expect.element(downloads()).toHaveTextContent("5");
	});

	it("keeps the viewer open over a reload, and closes it on another skin", async () => {
		const view = await render_();
		await page.getByRole("button", { name: "View preview 1 full size" }).click();
		await expect.element(page.getByRole("dialog")).toBeVisible();

		await view.rerender({ data: data("a") } as never);
		// A closing viewer stays on screen while it fades.
		await new Promise((done) => setTimeout(done, 600));
		await expect.element(page.getByRole("dialog")).toBeVisible();

		await view.rerender({ data: data("b") } as never);
		await expect.element(page.getByRole("dialog")).not.toBeInTheDocument();
	});
});
