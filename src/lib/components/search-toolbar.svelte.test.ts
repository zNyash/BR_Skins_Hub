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

	it("keeps Escape from a surrounding dialog while it uses it", async () => {
		render(Harness, { total: 3 });
		const seen: string[] = [];
		const listener = (e: KeyboardEvent) => seen.push(e.key);
		document.addEventListener("keydown", listener);
		try {
			const input = page.getByPlaceholder("Search items");
			await input.click();
			await userEvent.keyboard("Charlie");
			await userEvent.keyboard("{Escape}"); // closes the dropdown
			await userEvent.keyboard("{Escape}"); // clears the field
			await expect.element(input).toHaveValue("");
			expect(seen).not.toContain("Escape");
			await userEvent.keyboard("{Escape}"); // empty and closed: the dialog may close
			expect(seen).toContain("Escape");
		} finally {
			document.removeEventListener("keydown", listener);
		}
	});

	it("re-syncs the token layer when the query changes from outside", async () => {
		const { container } = render(Harness, { total: 3 });
		const input = container.querySelector("input")!;
		await page.getByPlaceholder("Search items").click();
		await userEvent.keyboard("a very long query that has to scroll the field sideways ".repeat(3));
		const layer = () => container.querySelector<HTMLElement>("[aria-hidden=true] > div")!;
		await expect.poll(() => input.scrollLeft).toBeGreaterThan(0);
		await page.getByRole("button", { name: "Set from outside" }).click();
		await expect.element(page.getByPlaceholder("Search items")).toHaveValue("is:hidden");
		await expect.poll(() => parseFloat(layer().style.translate) + input.scrollLeft).toBe(0);
	});
});
