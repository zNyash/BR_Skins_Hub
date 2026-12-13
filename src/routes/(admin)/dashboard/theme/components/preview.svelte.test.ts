import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import "../../../../layout.css";
import { afterEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { DEFAULT_THEME } from "../default-theme";
import Preview from "./preview.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

// #ff0000 comes back either as rgb or, after the emitter's oklch conversion, as its oklch form.
const isRed = (color: string) =>
	color === "rgb(255, 0, 0)" || color.startsWith("oklch(0.628 0.258 29");

function redLayerTheme() {
	const theme = structuredClone(DEFAULT_THEME);
	theme.layers.overrides["layer-1"] = { kind: "manual", css: "#ff0000" };
	return theme;
}

afterEach(() => document.querySelectorAll("[data-outside]").forEach((el) => el.remove()));

describe("Preview", () => {
	it("redeclares the aliases in its own scope", async () => {
		const outside = document.createElement("div");
		outside.className = "bg-card";
		outside.dataset.outside = "";
		document.body.append(outside);

		const screen = render(Preview, { theme: redLayerTheme() });

		const card = screen.getByTestId("sample-card");
		await expect.element(card).toBeInTheDocument();
		expect(isRed(getComputedStyle(card.element()).backgroundColor)).toBe(true);
		expect(isRed(getComputedStyle(outside).backgroundColor)).toBe(false);
	});

	it("portals the popover into the preview scope", async () => {
		await page.viewport(1200, 900);
		const screen = render(Preview, { theme: redLayerTheme() });

		await screen.getByRole("button", { name: "Open popover" }).click();
		const content = screen.getByText("Rendered inside the preview");
		await expect.element(content).toBeVisible();
		expect(content.element().closest('[data-testid="preview-scope"]')).not.toBeNull();
	});

	it("keeps the contrast list outside the draft scope", async () => {
		const theme = structuredClone(DEFAULT_THEME);
		theme.text = { kind: "manual", css: "#202020" };
		theme.layers.overrides["layer-1"] = { kind: "manual", css: "#202020" };
		const screen = render(Preview, { theme });

		const list = screen.getByText("Contrast (APCA)");
		await expect.element(list).toBeInTheDocument();
		const scope = screen.getByTestId("preview-scope").element();
		expect(scope.contains(list.element())).toBe(false);
		expect(scope.contains(screen.getByRole("slider", { name: "Preview hue" }).element())).toBe(
			false
		);
	});
});
