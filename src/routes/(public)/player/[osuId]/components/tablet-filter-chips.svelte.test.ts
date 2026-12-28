import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import "../../../../../routes/layout.css";
import TabletFilterChips from "./tablet-filter-chips.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const LONG = "Slimy Scylla Position Smoothing Exponential Moving Average";
const filters = [
	{ path: LONG, settings: [] },
	{ path: "Temporal Resampler", settings: [] }
];

describe("TabletFilterChips", () => {
	it("keeps a long name in the list on one faded line, and hover still selects", async () => {
		// Too narrow for any chip, so both filters sit behind the "2 filters" chip.
		const { container } = render(TabletFilterChips, { props: { filters } });
		(container as HTMLElement).style.width = "100px";
		await page.getByRole("button", { name: "2 filters" }).click();

		const long = page.getByRole("tab", { name: LONG });
		await expect.element(long).toBeVisible();
		const name = long.element().querySelector("span")!;
		await expect.poll(() => name.classList.contains("fade")).toBe(true);
		expect(long.element().getBoundingClientRect().height).toBeLessThan(48);

		const short = page.getByRole("tab", { name: "Temporal Resampler" });
		await short.hover();
		await expect.element(short).toHaveAttribute("aria-selected", "true");
	});
});
