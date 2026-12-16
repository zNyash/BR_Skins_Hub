import { beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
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

	it("removes a pressed chip's token", async () => {
		render(Harness, { query: "x !has:image" });
		await page.getByRole("button", { name: /No images/ }).click();
		expect(calls.at(-1)).toBe("x");
	});

	it("divides groups and shows counts", async () => {
		render(Harness, { query: "" });
		await expect.element(page.getByRole("group", { name: "Filter devices" })).toBeVisible();
		expect(page.getByRole("separator").elements()).toHaveLength(1);
		await expect.element(page.getByRole("button", { name: /Tablets/ })).toHaveTextContent("92");
	});
});
