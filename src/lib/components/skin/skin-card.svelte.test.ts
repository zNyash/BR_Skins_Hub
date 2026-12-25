import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import type { Skin } from "$lib/types";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import SkinCard from "./skin-card.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const skin = (download_count: number) =>
	({ _id: "s1", name: "Skin", preview_images: [], sources: [], download_count }) as unknown as Skin;

const players = ["A", "B", "C", "D"].map((name, i) => ({ osu_id: i + 1, name }));

describe("SkinCard", () => {
	it("is one tab stop: the title link", async () => {
		const { container } = render(SkinCard, {
			skin: {
				...skin(1234),
				_creationTime: 0,
				sources: [{ url: "" }],
				preview_images: [
					"data:image/gif;base64,R0lGODlhAQABAAAAACw=",
					"data:image/gif;base64,R0lGODlhAQABAAAAACwA"
				]
			} as unknown as Skin,
			players
		});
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

	it("shows no download count at 0", async () => {
		render(SkinCard, { skin: skin(0) });
		await expect.element(page.getByText("Skin", { exact: true })).toBeInTheDocument();
		expect(page.getByText("0 downloads").elements()).toHaveLength(0);
		render(SkinCard, { skin: skin(3) });
		await expect.element(page.getByText("3 downloads")).toBeInTheDocument();
	});
});
