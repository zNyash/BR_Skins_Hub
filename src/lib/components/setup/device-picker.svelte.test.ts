import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Harness from "./__tests__/device-picker-harness.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

describe("DevicePicker", () => {
	it("filters rows by the typed text and updates the bound query", async () => {
		render(Harness);
		await page.getByRole("combobox").fill("ctl");
		await expect.element(page.getByText("Wacom CTL-472")).toBeVisible();
		await expect.element(page.getByText("Huion H420X")).not.toBeInTheDocument();
		await expect.element(page.getByTestId("query")).toHaveTextContent("ctl");
		await expect.element(page.getByText("Not listed?")).toBeVisible();
	});

	it("matches the model the way the server does", async () => {
		render(Harness);
		await page.getByRole("combobox").fill("ctl472");
		await expect.element(page.getByText("Wacom CTL-472")).toBeVisible();
	});

	it("opens on click but not on focus", async () => {
		render(Harness);
		const input = page.getByRole("combobox");
		(input.element() as HTMLInputElement).focus();
		await expect.element(page.getByText("Huion H420X")).not.toBeInTheDocument();
		await input.click();
		await expect.element(page.getByText("Huion H420X")).toBeVisible();
	});
});
