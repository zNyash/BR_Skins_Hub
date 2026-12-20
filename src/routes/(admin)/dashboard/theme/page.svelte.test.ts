import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import "../../../layout.css";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { DRAFT_KEY } from "$lib/theme/v1/draft";
import Page from "./+page.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

describe("Theme page", () => {
	it("pins a layer into an editable override and unpins it", async () => {
		localStorage.removeItem(DRAFT_KEY);
		render(Page);
		const pin = page.getByRole("button", { name: "Pin layer-3" });
		await pin.click();
		await expect.element(pin).toHaveAttribute("aria-pressed", "true");
		await expect
			.element(page.getByRole("spinbutton", { name: "layer-3 lightness" }))
			.toHaveValue(32);
		await pin.click();
		await expect
			.element(page.getByRole("spinbutton", { name: "layer-3 lightness" }))
			.not.toBeInTheDocument();
	});

	it("turns an alias into a custom color that only commits valid input", async () => {
		localStorage.removeItem(DRAFT_KEY);
		render(Page);
		await page.getByRole("button", { name: /^Aliases/ }).click();
		await page.getByRole("combobox", { name: "card maps to" }).click();
		await page.getByRole("option", { name: "Custom…" }).click();

		const field = page.getByRole("textbox", { name: "card value" });
		await expect.element(field).toBeVisible();
		await field.fill("rgb(300 0 0");
		await expect.element(page.getByRole("alert")).toBeVisible();
		const saved = JSON.parse(localStorage.getItem(DRAFT_KEY)!);
		expect(saved.aliases.card.custom.css).toMatch(/^oklch\(/);
	});
});
