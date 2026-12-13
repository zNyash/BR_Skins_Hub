import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { Doc } from "$convex/_generated/dataModel";
import SkinCard from "./skin-card.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const skin = {
	_id: "s1",
	_creationTime: 0,
	name: "Skin",
	download_url: "",
	download_count: 1234,
	preview_images: [
		"data:image/gif;base64,R0lGODlhAQABAAAAACw=",
		"data:image/gif;base64,R0lGODlhAQABAAAAACwA"
	]
} as unknown as Doc<"skins">;

const players = ["A", "B", "C", "D"].map((name, i) => ({ osu_id: i + 1, name }));

describe("SkinCard", () => {
	it("is one tab stop: the title link", async () => {
		const { container } = render(SkinCard, { skin, players });
		await expect
			.element(page.getByRole("link", { name: "Skin" }))
			.toHaveAttribute("href", "/skins/s1");
		const focusable = container.querySelectorAll(
			"a:not([tabindex='-1']), button:not([tabindex='-1'])"
		);
		expect(focusable).toHaveLength(1);
		// Browsers make a scroll container a tab stop when nothing inside it can take focus.
		const scroller = container.querySelector<HTMLElement>(".snap-x");
		expect(scroller?.getAttribute("tabindex")).toBe("-1");
	});

	it("shows up to three players who use it", async () => {
		const { container } = render(SkinCard, { skin, players });
		await expect.element(page.getByText("A +3")).toBeVisible();
		expect(container.querySelectorAll("[data-slot=avatar]")).toHaveLength(3);
		await expect.element(page.getByText("1,234")).toBeVisible();
	});
});
