import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import "../../../layout.css";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { DRAFT_KEY } from "$lib/theme/draft";
import Page from "./+page.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const saved = () => JSON.parse(localStorage.getItem(DRAFT_KEY)!);

describe("Theme page", () => {
	it("sets every layer by hand in one step, and undo brings the curve back", async () => {
		localStorage.removeItem(DRAFT_KEY);
		render(Page);
		await page.getByRole("radio", { name: "By hand" }).click();
		await expect.poll(() => Object.keys(saved().layers.overrides)).toHaveLength(7);
		expect(saved().version).toBe(2);

		await page.getByRole("button", { name: "Undo" }).click();
		await expect.poll(() => saved().layers.overrides).toEqual({});
		await expect.element(page.getByRole("button", { name: "Undo" })).toBeDisabled();
	});
});
