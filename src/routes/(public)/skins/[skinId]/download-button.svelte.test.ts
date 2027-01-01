import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import DownloadButton from "./download-button.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const drive = { url: "https://drive.test/a", size: 2048, name: "Google Drive", in_place: true };
const mediafire = { url: "https://mf.test/b", name: "MediaFire", in_place: false };
const other = { url: "https://example.org/c", name: "example.org", in_place: false };

describe("DownloadButton", () => {
	it("is a plain Download link when there is one source", async () => {
		render(DownloadButton, { sources: [drive], onDownload: () => {} });
		await expect.element(page.getByRole("link", { name: /Download \.osk/ })).toBeVisible();
		await expect
			.element(page.getByRole("button", { name: "Other download sources" }))
			.not.toBeInTheDocument();
	});

	it("lists every source behind the arrow when there are several", async () => {
		const onDownload = vi.fn();
		render(DownloadButton, { sources: [drive, mediafire, other], onDownload });
		await page.getByRole("button", { name: "Other download sources" }).click();
		const items = page.getByRole("menuitem");
		await expect.element(items.nth(0)).toHaveTextContent(/Google Drive/);
		await expect.element(items.nth(1)).toHaveTextContent(/MediaFire/);
		await expect.element(items.nth(2)).toHaveTextContent(/example\.org/);
		await items.nth(1).click();
		expect(onDownload).toHaveBeenCalledOnce();
	});
});
