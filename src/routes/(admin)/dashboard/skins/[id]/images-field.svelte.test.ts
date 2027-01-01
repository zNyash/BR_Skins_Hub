import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { UNSAVED_GUARD } from "$lib/unsaved/context.svelte";
import { describe, expect, it } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import ImagesField from "./images-field.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const setup = (saving: boolean) =>
	render(ImagesField, {
		props: { images: [{ id: "a", kind: "url", url: "data:," }], skinName: "Cool" },
		context: new Map([[UNSAVED_GUARD, { saving }]])
	});

describe("ImagesField", () => {
	it("locks adding and removing while the skin saves, since the upload list is already set", async () => {
		setup(true);
		await expect.element(page.getByRole("button", { name: "Add images" })).toBeDisabled();
		await expect.element(page.getByRole("button", { name: "Remove image 1" })).toBeDisabled();

		const transfer = new DataTransfer();
		transfer.items.add(new File(["x"], "new.png", { type: "image/png" }));
		window.dispatchEvent(new DragEvent("drop", { dataTransfer: transfer, cancelable: true }));
		await new Promise((r) => requestAnimationFrame(r));
		expect(document.querySelectorAll("[data-sortable-item]")).toHaveLength(1);
	});

	it("leaves them usable otherwise", async () => {
		setup(false);
		await expect.element(page.getByRole("button", { name: "Add images" })).toBeEnabled();
		await expect.element(page.getByRole("button", { name: "Remove image 1" })).toBeEnabled();
	});
});
