import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import Dialog from "./skin-creator-dialog.svelte";

const { uploadOsk, request } = vi.hoisted(() => ({ uploadOsk: vi.fn(), request: vi.fn() }));
vi.mock("$app/navigation", () => ({ invalidate: vi.fn() }));
vi.mock("$lib/api", () => ({ request }));
vi.mock("$lib/osk/drive-upload", () => ({ uploadOsk }));
vi.mock("$lib/osk/osk", () => ({
	MAX_OSK_BYTES: 1000,
	readOsk: async (file: File) => ({ name: file.name })
}));

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const pick = (name: string) =>
	userEvent.upload(
		document.querySelector<HTMLInputElement>('input[type="file"]')!,
		new File(["x"], name)
	);
const create = () => page.getByRole("button", { name: "Create" }).click();
const sentLinks = () => request.mock.calls.map(([, { body }]) => body.sources[0].url);

describe("SkinCreatorDialog", () => {
	beforeEach(() => {
		uploadOsk.mockReset().mockImplementation(async (file: File) => `https://drive/${file.name}`);
		request.mockReset().mockRejectedValue(new Error("Nope"));
	});

	it("reuses the uploaded file when creating the skin is tried again", async () => {
		render(Dialog, { open: true, onCreated: () => {} });
		await pick("a.osk");
		await create();
		await expect.poll(() => request.mock.calls.length).toBe(1);
		await expect.element(page.getByText("a.osk", { exact: true })).toBeVisible();
		await create();
		await expect.poll(() => request.mock.calls.length).toBe(2);

		expect(uploadOsk).toHaveBeenCalledTimes(1);
		expect(sentLinks()).toEqual(["https://drive/a.osk", "https://drive/a.osk"]);
	});

	it("uploads again for another file, or after the dialog is reopened", async () => {
		const screen = render(Dialog, { open: true, onCreated: () => {} });
		await pick("a.osk");
		await create();
		await expect.poll(() => request.mock.calls.length).toBe(1);
		await page.getByRole("button", { name: "Remove file" }).click();
		await pick("b.osk");
		await create();
		await expect.poll(() => request.mock.calls.length).toBe(2);

		await screen.rerender({ open: false });
		await screen.rerender({ open: true });
		await pick("b.osk");
		await create();
		await expect.poll(() => request.mock.calls.length).toBe(3);

		expect(uploadOsk).toHaveBeenCalledTimes(3);
		expect(sentLinks()[1]).toBe("https://drive/b.osk");
	});

	it("uploads again when the optimize switch or the name changed", async () => {
		render(Dialog, { open: true, onCreated: () => {} });
		await pick("a.osk");
		await create();
		await expect.poll(() => request.mock.calls.length).toBe(1);
		await page.getByRole("switch").click();
		await create();
		await expect.poll(() => request.mock.calls.length).toBe(2);
		await page.getByLabelText("Name").fill("b");
		await create();
		await expect.poll(() => request.mock.calls.length).toBe(3);

		const sent = uploadOsk.mock.calls.map(([, name, { optimize }]) => [name, optimize]);
		expect(sent).toEqual([
			["a.osk", true],
			["a.osk", false],
			["b", false]
		]);
	});
});
