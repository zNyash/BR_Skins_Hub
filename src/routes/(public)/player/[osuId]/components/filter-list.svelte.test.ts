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

		const toggle = page.getByRole("button", { name: LONG, exact: true });
		await expect.element(toggle).toHaveAttribute("aria-expanded", "false");
		await expect.element(toggle).toHaveAccessibleDescription("No settings");
		await page.elementLocator(container.querySelector<HTMLElement>(".fade")!).click();
		await expect.element(toggle).toHaveAttribute("aria-expanded", "true");

		const name = container.querySelector<HTMLElement>("[data-filter-name]")!;
		expect(name.classList.contains("fade")).toBe(false);
		expect(getComputedStyle(name).whiteSpace).not.toBe("nowrap");
	});

	it("toggles from anywhere on the header except the remove button", async () => {
		const filters = [{ path: LONG, settings: [{ property: "Latency", value: "2" }] }];
		const { container } = render(FilterList, { props: { filters } });
		await expect.poll(() => container.querySelector(".filter-head")).not.toBeNull();
		await Promise.all(document.getAnimations().map((animation) => animation.finished));

		const head = container.querySelector(".filter-head")!.getBoundingClientRect();
		const remove = page
			.getByRole("button", { name: /remove slimy/i })
			.element()
			.getBoundingClientRect();
		// Down the header in 2px steps, so the padding and the gap between the two lines count too.
		for (let y = head.top + 1; y < head.bottom; y += 2) {
			for (const x of [head.left + 2, head.left + 60, remove.left - 6]) {
				const hit = document.elementFromPoint(x, y)?.closest("button");
				expect(hit?.getAttribute("aria-expanded"), `at ${x}, ${y}`).toBe("false");
			}
		}
	});
});
