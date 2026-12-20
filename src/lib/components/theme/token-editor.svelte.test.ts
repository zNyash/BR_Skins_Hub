import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import "../../../routes/layout.css";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import { parseColor } from "$lib/theme/color";
import { DEFAULT_THEME } from "$lib/theme/v1/default-theme";
import type { Token } from "$lib/theme/v1/model";
import Harness from "./__tests__/token-editor-harness.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

function setup() {
	const state = { token: structuredClone(DEFAULT_THEME.accent) };
	render(Harness, { token: state.token, ontoken: (t: Token) => (state.token = t) });
	return state;
}

describe("TokenEditor", () => {
	it("turns a derived token into a hand-picked one with a valid color", async () => {
		const state = setup();
		await page.getByRole("button", { name: "Hand-picked" }).click();
		await expect.poll(() => state.token.kind).toBe("manual");
		const token = state.token as Extract<Token, { kind: "manual" }>;
		expect(parseColor(token.css)).not.toBeNull();
	});
});
