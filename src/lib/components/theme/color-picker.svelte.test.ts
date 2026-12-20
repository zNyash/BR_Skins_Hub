import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import "../../../routes/layout.css";
import { describe, expect, it } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { Color } from "$lib/theme/model";
import Harness from "./__tests__/color-picker-harness.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

function setup(start: Color, extra: { pageHue?: number; matched?: boolean } = {}) {
	const calls: [Color, string][] = [];
	render(Harness, { start, ...extra, onchange: (c: Color, p: string) => calls.push([c, p]) });
	return calls;
}

const exact: Color = { l: 60, c: 0.1, h: 10, follow: false };

describe("ColorPicker", () => {
	it("applies a typed CSS color as an exact color", async () => {
		const calls = setup({ l: 75, c: 0.16, h: 0, follow: true });
		const box = page.getByRole("textbox", { name: "Any CSS color" });
		await box.fill("#ff0000");
		await userEvent.keyboard("{Enter}");
		await expect
			.poll(() => calls.at(-1))
			.toEqual([{ l: 62.8, c: 0.258, h: 29, follow: false }, "end"]);
	});

	it("shows an error and changes nothing for text that isn't a color", async () => {
		const calls = setup(exact);
		const box = page.getByRole("textbox", { name: "Any CSS color" });
		await box.fill("red;}body{}");
		await userEvent.keyboard("{Enter}");
		await expect.element(page.getByText("Invalid color")).toBeVisible();
		expect(calls).toEqual([]);
	});

	it("keeps the look when the color starts following the page", async () => {
		const calls = setup(exact, { pageHue: 350 });
		await page.getByRole("switch", { name: "Follows my page" }).click();
		await expect.poll(() => calls.at(-1)?.[0]).toEqual({ ...exact, h: 20, follow: true });
		await expect.element(page.getByRole("textbox", { name: "Hue" })).toHaveValue("+20°");
	});

	it("copies a swatch from the theme", async () => {
		const calls = setup(exact);
		await page.getByRole("button", { name: "layer-3" }).click();
		await expect.poll(() => calls.at(-1)?.[0]).toEqual({ l: 32, c: 0.035, h: 0, follow: true });
	});

	it("shows only the hue while a status matches the accent", async () => {
		setup(exact, { matched: true });
		await expect.element(page.getByRole("slider", { name: "Hue" })).toBeVisible();
		expect(page.getByRole("slider").all()).toHaveLength(1);
	});

	it("moves the square by keyboard, keeping chroma inside what screens show", async () => {
		const calls = setup({ l: 60, c: 0.05, h: 250, follow: false });
		const square = page.getByRole("slider", { name: "accent-color lightness and chroma" });
		await square.click({ position: { x: 1, y: 1 } });
		calls.length = 0;
		(square.element() as HTMLElement).focus();
		await userEvent.keyboard("{ArrowUp}");
		await expect.poll(() => calls.at(-1)?.[1]).toBe("end");
		const [{ l, c }] = calls.at(-1)!;
		expect(l).toBeGreaterThan(95);
		expect(c).toBeLessThan(0.05);
	});
});
