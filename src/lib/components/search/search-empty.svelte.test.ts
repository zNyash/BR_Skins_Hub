import "../../../routes/layout.css";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import SearchEmpty from "./search-empty.svelte";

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
