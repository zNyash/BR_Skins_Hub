import { beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { tick } from "svelte";
import "../../../routes/layout.css";
import { render } from "vitest-browser-svelte";
import Harness, { calls } from "./__tests__/query-chips-harness.svelte";

describe("QueryChips", () => {
	beforeEach(() => {
		calls.length = 0;
	});

	it("shows a chip pressed when its token is in the query", async () => {
		render(Harness, { query: "cosu -has:image" });
		await expect
			.element(page.getByRole("button", { name: /No images/ }))
			.toHaveAttribute("aria-pressed", "true");
		await expect
			.element(page.getByRole("button", { name: /Tablets/ }))
			.toHaveAttribute("aria-pressed", "false");
	});

	it("adds a token, replacing its rivals", async () => {
		render(Harness, { query: "type:mouse !has:image" });
		await page.getByRole("button", { name: /Tablets/ }).click();
		expect(calls.at(-1)).toBe("!has:image type:tablet");
	});

	it("keeps phones to one row that scrolls, fading the side with more chips", async () => {
		await page.viewport(375, 700);
		render(Harness, { query: "", width: 160 });
		const group = page.getByRole("group", { name: "Filter devices" });
		await expect.element(group).toHaveAttribute("data-fade", "end");
		const el = group.element() as HTMLElement;
		expect(el.scrollWidth).toBeGreaterThan(el.clientWidth);
		el.scrollLeft = el.scrollWidth;
		el.dispatchEvent(new Event("scroll"));
		await tick();
		await expect.element(group).toHaveAttribute("data-fade", "start");
	});

	it("wraps on wide screens, with no fade", async () => {
		await page.viewport(1200, 700);
		render(Harness, { query: "", width: 160 });
		await expect
			.element(page.getByRole("group", { name: "Filter devices" }))
			.toHaveAttribute("data-fade", "none");
	});
});
