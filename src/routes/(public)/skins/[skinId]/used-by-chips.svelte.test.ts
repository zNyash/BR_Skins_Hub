import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import UsedByChips from "./used-by-chips.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const players = Array.from({ length: 20 }, (_, i) => ({
	_id: `p${i}`,
	osu_id: i + 1,
	name: `Player ${i + 1}`
}));

describe("UsedByChips", () => {
	it("shows 12 faces, then the rest after +8", async () => {
		render(UsedByChips, { players });
		expect(page.getByRole("link").elements()).toHaveLength(12);
		await expect.element(page.getByText("Player 1", { exact: true })).toBeVisible();
		await expect
			.element(page.getByRole("button", { name: "Show 8 more players" }))
			.toHaveTextContent("+8");
		await page.getByRole("button", { name: "Show 8 more players" }).click();
		expect(page.getByRole("link").elements()).toHaveLength(20);
		await page.getByRole("button", { name: "Show less" }).click();
		expect(page.getByRole("link").elements()).toHaveLength(12);
	});

	it("has no +N with 12 players or fewer", async () => {
		render(UsedByChips, { players: players.slice(0, 12) });
		await expect.element(page.getByText("Used by 12 players")).toBeInTheDocument();
		expect(page.getByRole("button").elements()).toHaveLength(0);
	});
});
