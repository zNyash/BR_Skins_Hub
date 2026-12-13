import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import "../../../layout.css";
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { DRAFT_KEY } from "./draft";
import Page from "./+page.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const GROUPS = ["Text", "Accent", "Status", "Aliases", "Radius", "Motion"];

describe("Theme page", () => {
	it("opens every group with its controls", async () => {
		localStorage.removeItem(DRAFT_KEY);
		await page.viewport(1400, 900);
		render(Page);
		for (const name of GROUPS)
			await page.getByRole("button", { name: new RegExp(`^${name}`) }).click();

		await expect.element(page.getByRole("group", { name: "Chroma mode" })).toBeVisible();
		await expect.element(page.getByRole("button", { name: "Show all 25" })).toBeVisible();
		await expect.element(page.getByRole("button", { name: "Play fast" })).toBeVisible();
		expect(document.querySelector('[role="alert"]')).toBeNull();
	});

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

	it("steps the lightness rounding by whole units", async () => {
		localStorage.removeItem(DRAFT_KEY);
		render(Page);
		const round = page.getByRole("spinbutton", { name: "Lightness rounding step" });
		await round.click();
		await userEvent.keyboard("{ArrowUp}");
		await expect.element(round).toHaveValue(2);
		await expect.poll(() => JSON.parse(localStorage.getItem(DRAFT_KEY)!).layers.l.round).toBe(2);
	});

	it("names the chroma curve fields without a unit", async () => {
		localStorage.removeItem(DRAFT_KEY);
		await page.viewport(1400, 900);
		render(Page);
		await page.getByRole("radio", { name: "Curve" }).click();
		await expect
			.element(page.getByRole("spinbutton", { name: "Chroma curve from", exact: true }))
			.toBeVisible();
	});
});
