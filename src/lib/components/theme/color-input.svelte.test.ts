import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import "../../../routes/layout.css";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Harness from "./__tests__/color-input-harness.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

function setup(css = "#000000") {
	const state = { css };
	render(Harness, { css, oncss: (next: string) => (state.css = next) });
	return { state, field: page.getByRole("textbox", { name: "on-accent-color value" }) };
}

describe("ColorInput", () => {
	it("keeps the last valid color when the text isn't one", async () => {
		const { state, field } = setup();
		await field.fill("banana");
		await expect.element(page.getByRole("alert")).toBeVisible();
		expect(state.css).toBe("#000000");
	});
});
