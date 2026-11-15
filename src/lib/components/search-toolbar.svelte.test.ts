import "../../routes/layout.css";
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

	it("keeps the control height whether empty or not", async () => {
		const { container } = render(Harness, { total: 3 });
		const group = () => container.querySelector("[data-slot=input-group]")!;
		const empty = group().getBoundingClientRect().height;
		expect(empty).toBeGreaterThanOrEqual(36);
		await page.getByPlaceholder("Search items").fill("Charlie");
		await expect.poll(() => group().getBoundingClientRect().height).toBe(empty);
	});

	it("Tab completes a key, keeping focus", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("down");
		await expect.element(page.getByRole("option", { name: /downloads:/ })).toBeVisible();
		await userEvent.keyboard("{Tab}");
		await expect.element(input).toHaveValue("downloads:");
		await expect.element(input).toHaveFocus();
	});

	it("Tab after a complete filter adds a space", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("downloads:>100");
		await userEvent.keyboard("{Tab}");
		await expect.element(input).toHaveValue("downloads:>100 ");
		await expect.element(input).toHaveFocus();
		expect((input.element() as HTMLInputElement).selectionStart).toBe(15);
	});

	it("Tab with nothing to complete moves focus as usual", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("zzz ");
		let prevented: boolean | undefined;
		const spy = (e: KeyboardEvent) => {
			if (e.key === "Tab") prevented = e.defaultPrevented;
		};
		document.addEventListener("keydown", spy);
		try {
			await userEvent.keyboard("{Tab}");
			expect(prevented).toBe(false);
			await expect.element(input).not.toHaveFocus();
		} finally {
			document.removeEventListener("keydown", spy);
		}
	});

	it("replaces only the token at the caret", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.fill("abc upd xyz");
		await userEvent.keyboard("{End}{ArrowLeft}{ArrowLeft}{ArrowLeft}{ArrowLeft}");
		await expect.element(page.getByRole("option", { name: /updated:/ })).toBeVisible();
		await userEvent.keyboard("{Tab}");
		await expect.element(input).toHaveValue("abc updated: xyz");
	});

	it("Enter closes the suggestions without opening anything", async () => {
		const onPick = vi.fn();
		render(Harness, { total: 3, onPick });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("Charlie");
		await expect.element(page.getByRole("listbox")).toBeVisible();
		await userEvent.keyboard("{Enter}");
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		await expect.element(input).toHaveValue("Charlie");
		expect(onPick).not.toHaveBeenCalled();
	});

	it("Ctrl+Enter opens the top item", async () => {
		const onPick = vi.fn();
		render(Harness, { total: 3, onPick });
		await page.getByPlaceholder("Search items").click();
		await userEvent.keyboard("Charlie");
		await expect.element(page.getByRole("option", { name: /Charlie/ })).toBeVisible();
		await userEvent.keyboard("{Control>}{Enter}{/Control}");
		expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ name: "Charlie" }));
	});

	it("clicking an item opens it", async () => {
		const onPick = vi.fn();
		render(Harness, { total: 3, onPick });
		await page.getByPlaceholder("Search items").click();
		await userEvent.keyboard("Charlie");
		await page.getByRole("option", { name: /Charlie/ }).click();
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
		// The open dropdown covers the button; click it without moving the pointer.
		(page.getByRole("button", { name: "Set from outside" }).element() as HTMLElement).click();
		await expect.element(page.getByPlaceholder("Search items")).toHaveValue("is:hidden");
		await expect.poll(() => parseFloat(layer().style.translate) + input.scrollLeft).toBe(0);
	});
});
