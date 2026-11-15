import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Harness from "./search-toolbar-harness.svelte";

describe("SearchToolbar", () => {
	it("shows how many are shown", async () => {
		render(Harness, { total: 3 });
		await page.getByPlaceholder("Search items").fill("Charlie");
		await expect.element(page.getByText("1 of 3 shown")).toBeVisible();
	});

	it("suggests a key and Enter inserts it, keeping focus", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("upd");
		await expect.element(page.getByRole("option", { name: /updated:/ })).toBeVisible();
		await userEvent.keyboard("{Enter}");
		await expect.element(input).toHaveValue("updated:");
		await expect.element(input).toHaveFocus();
	});

	it("replaces only the token at the caret", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.fill("abc upd xyz");
		await userEvent.keyboard("{End}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}");
		await expect.element(page.getByRole("option", { name: /updated:/ })).toBeVisible();
		await userEvent.keyboard("{Enter}");
		await expect.element(input).toHaveValue("abc updated: xyz");
	});

	it("Enter on an item opens it", async () => {
		const onPick = vi.fn();
		render(Harness, { total: 3, onPick });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("Charlie");
		await expect.element(page.getByRole("option", { name: /Charlie/ })).toBeVisible();
		await userEvent.keyboard("{Enter}");
		expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ name: "Charlie" }));
	});

	it("Escape closes the suggestions, a second Escape clears", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("Charlie");
		await expect.element(page.getByRole("listbox")).toBeVisible();
		await userEvent.keyboard("{Escape}");
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		await expect.element(input).toHaveValue("Charlie");
		await userEvent.keyboard("{Escape}");
		await expect.element(input).toHaveValue("");
	});

	it("marks a known key with an unknown value as invalid", async () => {
		const { container } = render(Harness, { total: 3 });
		await page.getByPlaceholder("Search items").fill("is:bogus");
		await expect.poll(() => container.querySelector('[data-status="invalid"]')).not.toBeNull();
		expect(container.querySelector('[data-status="invalid"]')?.textContent).toBe("is:bogus");
	});
});
