import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Harness from "./__tests__/list-pane-harness.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

describe("ListPane", () => {
	it("keeps the editor mounted when the layout crosses the phone breakpoint", async () => {
		const { rerender } = render(Harness, { isDesktop: true });
		const input = page.getByLabelText("Draft");
		await input.fill("unsaved");
		const node = input.element();

		await rerender({ isDesktop: false });
		await expect.element(page.getByRole("dialog", { name: "Editor" })).toBeVisible();
		expect(input.element()).toBe(node);
		expect((node as HTMLInputElement).value).toBe("unsaved");

		await rerender({ isDesktop: true });
		expect(input.element()).toBe(node);
		expect((node as HTMLInputElement).value).toBe("unsaved");
	});
});
