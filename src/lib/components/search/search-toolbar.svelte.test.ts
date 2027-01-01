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

	it("Enter completes the highlighted key", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("do");
		await expect.element(page.getByRole("option", { name: /downloads:/ })).toBeVisible();
		await userEvent.keyboard("{Enter}");
		await expect.element(input).toHaveValue("downloads:");
		await expect.element(input).toHaveFocus();
	});

	it("Enter completes a value typed after leaving and coming back", async () => {
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("is");
		(input.element() as HTMLInputElement).blur();
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		await input.click();
		await userEvent.keyboard("{End}:");
		await expect.element(page.getByRole("option", { name: /hidden/i })).toBeVisible();
		await userEvent.keyboard("{Enter}");
		await expect.element(input).toHaveValue("is:hidden ");
	});

	it("Enter with nothing to pick closes the suggestions without opening anything", async () => {
		const onPick = vi.fn();
		render(Harness, { total: 3, onPick });
		const input = page.getByPlaceholder("Search items");
		await input.click();
		await userEvent.keyboard("updated:after(");
		await expect.element(page.getByRole("listbox")).toBeVisible();
		await userEvent.keyboard("{Enter}");
		await expect.element(page.getByRole("listbox")).not.toBeInTheDocument();
		await expect.element(input).toHaveValue("updated:after(");
		expect(onPick).not.toHaveBeenCalled();
	});

	it("Ctrl+Enter opens the first result", async () => {
		const onPick = vi.fn();
		render(Harness, { total: 3, onPick });
		await page.getByPlaceholder("Search items").click();
		await userEvent.keyboard("Charlie");
		await userEvent.keyboard("{Control>}{Enter}{/Control}");
		expect(onPick).toHaveBeenCalledWith(expect.objectContaining({ name: "Charlie" }));
	});

	it("shows the Ctrl+Enter hint only while it would open something", async () => {
		// A narrow field hides the words.
		await page.viewport(1024, 600);
		render(Harness, { total: 3 });
		const input = page.getByPlaceholder("Search items");
		const hint = page.getByText("top result");
		await input.click();
		await expect.element(hint).not.toBeInTheDocument();
		await userEvent.keyboard("Charlie");
		await expect.element(hint).toBeVisible();
		(input.element() as HTMLInputElement).blur();
		await expect.element(hint).not.toBeInTheDocument();
		await input.click();
		await expect.element(hint).toBeVisible();
		await userEvent.keyboard("zzzz");
		await expect.element(hint).not.toBeInTheDocument();
	});

	it("shows no Ctrl+Enter hint when the list has nothing to open", async () => {
		render(Harness, { total: 3, noHref: true });
		await page.getByPlaceholder("Search items").click();
		await userEvent.keyboard("Charlie");
		await expect.element(page.getByText("1 of 3 shown")).toBeVisible();
		await expect.element(page.getByText("top result")).not.toBeInTheDocument();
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
