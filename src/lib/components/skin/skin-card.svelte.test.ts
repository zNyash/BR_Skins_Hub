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

describe("SkinCard", () => {
	it("shows no download count at 0", async () => {
		render(SkinCard, { skin: skin(0) });
		await expect.element(page.getByText("Skin", { exact: true })).toBeInTheDocument();
		expect(page.getByText("0 downloads").elements()).toHaveLength(0);
		render(SkinCard, { skin: skin(3) });
		await expect.element(page.getByText("3 downloads")).toBeInTheDocument();
	});
});
