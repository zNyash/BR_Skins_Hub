import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import "../../../routes/layout.css";
import { describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Harness from "./__tests__/search-toolbar-harness.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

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
		await userEvent.keyboard("is:hidden");
		await userEvent.keyboard("{Tab}");
		await expect.element(input).toHaveValue("is:hidden ");
		await expect.element(input).toHaveFocus();
		expect((input.element() as HTMLInputElement).selectionStart).toBe(10);
	});

	it("shows filter cards, not items, on an empty bar", async () => {
		render(Harness, { total: 3 });
		await page.getByPlaceholder("Search items").click();
		const card = page.getByRole("option", { name: /downloads:/ });
		await expect.element(card).toBeVisible();
		await expect.element(card).toHaveTextContent(/How many times it was downloaded/);
		await expect.element(card).toHaveTextContent(/downloads:over\(100\)/);
		await userEvent.keyboard("Alpha");
		await expect.element(page.getByRole("option", { name: /Alpha/ })).not.toBeInTheDocument();
	});

	it("picking a final value adds a space, ready for the next word", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("is:");
		await page.getByRole("option", { name: /hidden/ }).click();
		await expect.element(input).toHaveValue("is:hidden ");
		expect((input.element() as HTMLInputElement).selectionStart).toBe(10);
	});

	it("picking over(…) leaves the caret inside the parentheses", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("downloads:");
		await page.getByRole("option", { name: /over\(…\)/ }).click();
		await expect.element(input).toHaveValue("downloads:over()");
		await expect.element(input).toHaveFocus();
		expect((input.element() as HTMLInputElement).selectionStart).toBe(15);
	});

	it("Tab through a field the user didn't touch leaves the query alone", async () => {
		render(Harness, { total: 3, initial: "tag:anime" });
		const input = page.getByPlaceholder("Search items");
		const el = input.element() as HTMLInputElement;
		// Tabbing in: focus with the caret at the end, but no typing or clicking.
		el.focus();
		el.setSelectionRange(el.value.length, el.value.length);
		await userEvent.keyboard("{Tab}");
		await expect.element(input).toHaveValue("tag:anime");
		await expect.element(input).not.toHaveFocus();
	});

	it("Tab on a complete text value keeps it and adds a space", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("tag:anime");
		await expect.element(page.getByRole("option", { name: /anime-style/ })).toBeVisible();
		await userEvent.keyboard("{Tab}");
		await expect.element(input).toHaveValue("tag:anime ");
		await expect.element(input).toHaveFocus();
	});

	it("shows the open key hint when the list links to pages", async () => {
		render(Harness, { total: 3 });
		await page.getByPlaceholder("Search items").click();
		await expect.element(page.getByText(/Enter open first/)).toBeInTheDocument();
		await expect.element(page.getByText(/!key:value excludes/)).toBeInTheDocument();
	});

	it("leaves the open key hint out for a list without links", async () => {
		render(Harness, { total: 3, noHref: true });
		await page.getByPlaceholder("Search items").click();
		await userEvent.keyboard("tag:");
		await expect.element(page.getByText(/Esc close/)).toBeInTheDocument();
		expect(page.getByText(/Esc close/).element().textContent).not.toMatch(/open/);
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
		await userEvent.keyboard("do");
		await expect.element(page.getByRole("listbox")).toBeVisible();
		await userEvent.keyboard("{Enter}");
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		await expect.element(input).toHaveValue("do");
		expect(onPick).not.toHaveBeenCalled();
	});

	it("Enter picks the filter you moved to with the arrows", async () => {
		const onPick = vi.fn();
		render(Harness, { total: 3, onPick });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("do");
		await expect.element(page.getByRole("option", { name: /downloads:/ })).toBeVisible();
		await userEvent.keyboard("{ArrowDown}{ArrowUp}{Enter}");
		await expect.element(input).toHaveValue("downloads:");
		await expect.element(input).toHaveFocus();
		await expect.element(page.getByRole("listbox")).toBeVisible();
		expect(onPick).not.toHaveBeenCalled();
	});

	it("Enter after typing more goes back to just closing", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("d");
		await expect.element(page.getByRole("listbox")).toBeVisible();
		await userEvent.keyboard("{ArrowDown}o{Enter}");
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		await expect.element(input).toHaveValue("do");
	});

	it("Ctrl+Enter opens the first result", async () => {
		const onPick = vi.fn();
		render(Harness, { total: 3, onPick });
		await page.getByPlaceholder("Search items").click();
		await userEvent.keyboard("Charlie");
		await userEvent.keyboard("{Control>}{Enter}{/Control}");
		expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ name: "Charlie" }));
	});

	it("Ctrl+Enter with no results does nothing", async () => {
		const onPick = vi.fn();
		render(Harness, { total: 3, onPick });
		await page.getByPlaceholder("Search items").click();
		await userEvent.keyboard("zzzz");
		await userEvent.keyboard("{Control>}{Enter}{/Control}");
		expect(onPick).not.toHaveBeenCalled();
	});

	it("Escape closes the suggestions, a second Escape clears", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("do");
		await expect.element(page.getByRole("listbox")).toBeVisible();
		await userEvent.keyboard("{Escape}");
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		await expect.element(input).toHaveValue("do");
		await userEvent.keyboard("{Escape}");
		await expect.element(input).toHaveValue("");
	});

	it("Ctrl+Space opens the closed suggestions without typing a space", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("do");
		await userEvent.keyboard("{Escape}");
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		await userEvent.keyboard("{Control>} {/Control}");
		await expect.element(page.getByRole("listbox")).toBeVisible();
		await expect.element(input).toHaveValue("do");
	});

	it("Ctrl+Space opens even when an input method reports the key as Process", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("{Escape}");
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		input.element().dispatchEvent(
			new KeyboardEvent("keydown", {
				key: "Process",
				code: "Space",
				ctrlKey: true,
				bubbles: true,
				cancelable: true
			})
		);
		await expect.element(page.getByRole("listbox")).toBeVisible();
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
			await userEvent.keyboard("do");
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
