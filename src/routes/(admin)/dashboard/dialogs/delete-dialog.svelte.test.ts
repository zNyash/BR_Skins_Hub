import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { beforeEach, describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Harness, { calls } from "./__tests__/delete-dialog-harness.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

describe("DeleteDialog", () => {
	beforeEach(() => {
		calls.count = 0;
	});

	it("keeps the dialog open when delete fails", async () => {
		render(Harness, { fail: true });
		const dialog = page.getByRole("dialog", { name: "Delete player" });
		await dialog.getByRole("button", { name: "Delete" }).click();
		await expect.poll(() => calls.count).toBe(1);
		await expect.element(dialog).toBeVisible();
	});
});
