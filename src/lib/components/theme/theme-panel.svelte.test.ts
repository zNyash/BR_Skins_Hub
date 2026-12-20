import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import "../../../routes/layout.css";
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { PanelState } from "./theme-panel.svelte";
import Harness from "./__tests__/theme-panel-harness.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

describe("ThemePanel", () => {
	it("sets a layer by hand from its row's picker", async () => {
		const changes: PanelState[] = [];
		render(Harness, { onchange: (next: PanelState) => changes.push(next) });
		await page.getByRole("button", { name: /^layer-2/ }).click();
		await page.getByRole("textbox", { name: "Any CSS color" }).fill("#ff0000");
		await userEvent.keyboard("{Enter}");
		await expect
			.poll(() => changes.at(-1)?.theme.layers.overrides["layer-2"])
			.toEqual({ l: 62.8, c: 0.258, h: 29, follow: false });
		await expect.element(page.getByRole("button", { name: "Back to curve" })).toBeVisible();
	});
});
