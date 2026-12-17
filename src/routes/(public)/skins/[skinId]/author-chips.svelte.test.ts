import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import AuthorChips from "./author-chips.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

describe("AuthorChips", () => {
	it("links players and leaves other names as plain chips", async () => {
		const { container } = render(AuthorChips, {
			parts: [{ text: "Garin", osu_id: 1 }, { text: ", " }, { text: "Various" }]
		});
		await expect
			.element(page.getByRole("link", { name: "Garin" }))
			.toHaveAttribute("href", "/player/1");
		await expect.element(page.getByText("Various")).toBeInTheDocument();
		expect(page.getByRole("link").elements()).toHaveLength(1);
		expect(container.textContent).not.toContain(",");
	});
});
