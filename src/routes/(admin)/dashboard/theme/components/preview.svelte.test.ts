import "../../../../layout.css";
import { describe, expect, it } from "vitest";
import { render } from "vitest-browser-svelte";
import { DEFAULT_THEME } from "../default-theme";
import Preview from "./preview.svelte";

// #ff0000 comes back either as rgb or, after the emitter's oklch conversion, as its oklch form.
const isRed = (color: string) =>
	color === "rgb(255, 0, 0)" || color.startsWith("oklch(0.628 0.258 29");

describe("Preview", () => {
	it("redeclares the aliases in its own scope", async () => {
		const theme = structuredClone(DEFAULT_THEME);
		theme.layers.overrides["layer-1"] = { kind: "manual", css: "#ff0000" };
		const screen = render(Preview, { theme });

		const card = screen.getByTestId("sample-card");
		await expect.element(card).toBeInTheDocument();
		expect(isRed(getComputedStyle(card.element()).backgroundColor)).toBe(true);
		expect(isRed(getComputedStyle(document.body).backgroundColor)).toBe(false);
	});
});
