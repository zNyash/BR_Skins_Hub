import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import "../../../routes/layout.css";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import SearchEmpty from "./search-empty.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

describe("SearchEmpty", () => {
	it("says nothing matched the query and clears it", async () => {
		const onclear = vi.fn();
		render(SearchEmpty, { noun: "skins", query: "zzz", onclear });
		await expect.element(page.getByText("No skins found")).toBeVisible();
		await expect.element(page.getByText('Nothing matches "zzz".')).toBeVisible();
		await page.getByRole("button", { name: "Clear search" }).click();
		expect(onclear).toHaveBeenCalledTimes(1);
	});
});
