import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import "../../../../../routes/layout.css";
import FilterList from "./filter-list.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const LONG = "Slimy Scylla Position Smoothing Exponential Moving Average";

describe("FilterList", () => {
	it("fades a long name out on one line, and opening the filter wraps it in full", async () => {
		const filters = [{ path: LONG, settings: [] }];
		const { container } = render(FilterList, { props: { filters } });
		(container as HTMLElement).style.width = "250px";

		await expect.poll(() => container.querySelector(".fade")?.textContent).toContain("Slimy");
		expect(container.querySelector(".truncate")).toBeNull();

		const toggle = page.getByRole("button", { name: LONG, exact: true }).last();
		await expect.element(toggle).toHaveAttribute("aria-expanded", "false");
		await page.elementLocator(container.querySelector<HTMLElement>(".fade")!).click();
		await expect.element(toggle).toHaveAttribute("aria-expanded", "true");

		const name = container.querySelector<HTMLElement>("button.text-body-strong")!;
		expect(name.classList.contains("fade")).toBe(false);
		expect(getComputedStyle(name).whiteSpace).not.toBe("nowrap");
	});
});
