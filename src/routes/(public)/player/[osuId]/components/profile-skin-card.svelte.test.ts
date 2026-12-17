import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { PlayerSkin } from "$lib/types";
import ProfileSkinCard from "./profile-skin-card.svelte";
import SkinOptions from "./skin-options.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const { saveSkin, reload } = vi.hoisted(() => ({
	saveSkin: vi.fn(),
	reload: vi.fn<(...args: unknown[]) => Promise<void>>(async () => {})
}));
vi.mock("../save-skin", () => ({ saveSkin }));
// The router isn't running: the reload after saving has nothing to reload.
vi.mock("$app/navigation", async (original) => ({
	...(await original<typeof import("$app/navigation")>()),
	invalidate: (...args: unknown[]) => reload(...args)
}));

const player = { _id: "p1", osu_id: 1 };

function skin(over: Partial<PlayerSkin>): PlayerSkin {
	return {
		_id: "s1",
		_creationTime: 0,
		name: "Skin one",
		download_url: "",
		download_count: 5,
		preview_images: [],
		hidden: false,
		main: false,
		mods: [],
		others: [],
		order: 0,
		...over
	} as PlayerSkin;
}

beforeEach(() => {
	saveSkin.mockReset();
	saveSkin.mockResolvedValue(undefined);
	reload.mockClear();
});

describe("ProfileSkinCard", () => {
	it("shows mod tags in osu! order, the Main badge and others", async () => {
		render(ProfileSkinCard, {
			skin: skin({ main: true, mods: ["HD", "DT"], others: [{ osu_id: 2, name: "b" }] }),
			player,
			editable: false
		});
		const hd = page.getByText("HD", { exact: true }).element();
		const dt = page.getByText("DT", { exact: true }).element();
		expect(hd.compareDocumentPosition(dt) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
		await expect.element(page.getByText("Main")).toBeVisible();
		await expect.element(page.getByText("+1")).toBeVisible();
		await expect.element(page.getByRole("button", { name: /Options for/ })).not.toBeInTheDocument();
	});

	it("offers the options button only in edit mode", async () => {
		render(ProfileSkinCard, { skin: skin({}), player, editable: true });
		await expect.element(page.getByRole("button", { name: /Options for/ })).toBeVisible();
	});
});

describe("SkinOptions", () => {
	it("saves the whole new state on each toggle, on top of the reloaded one", async () => {
		const { rerender } = render(SkinOptions, { skin: skin({}), player });
		await page.getByRole("button", { name: /Options for/ }).click();
		await page.getByRole("button", { name: "HD" }).click();
		await vi.waitFor(() => expect(saveSkin).toHaveBeenCalledTimes(1));
		// What the page's reload brings back after the first save.
		await rerender({ skin: skin({ mods: ["HD"] }), player });
		await page.getByRole("button", { name: "DT" }).click();
		await vi.waitFor(() =>
			expect(saveSkin).toHaveBeenLastCalledWith("p1", 1, "s1", {
				main: false,
				hidden: false,
				mods: ["HD", "DT"]
			})
		);
	});

	it("sends saves one at a time, the latest state last", async () => {
		let finishFirst!: () => void;
		saveSkin.mockImplementationOnce(() => new Promise<void>((r) => (finishFirst = r)));
		render(SkinOptions, { skin: skin({}), player });
		await page.getByRole("button", { name: /Options for/ }).click();
		await page.getByRole("button", { name: "HD" }).click();
		await page.getByRole("button", { name: "HR" }).click();
		await page.getByRole("button", { name: "DT" }).click();
		// The first save is still running, so nothing else has gone out yet.
		expect(saveSkin).toHaveBeenCalledTimes(1);
		finishFirst();
		await vi.waitFor(() => expect(saveSkin).toHaveBeenCalledTimes(2));
		expect(saveSkin).toHaveBeenLastCalledWith("p1", 1, "s1", {
			main: false,
			hidden: false,
			mods: ["HD", "HR", "DT"]
		});
	});

	it("still saves a toggle made while the player reloads", async () => {
		let finishReload!: () => void;
		reload.mockImplementationOnce(() => new Promise<void>((r) => (finishReload = r)));
		render(SkinOptions, { skin: skin({}), player });
		await page.getByRole("button", { name: /Options for/ }).click();
		await page.getByRole("button", { name: "HD" }).click();
		await vi.waitFor(() => expect(reload).toHaveBeenCalledTimes(1));
		// The first save is done and the reload is running.
		await page.getByRole("button", { name: "DT" }).click();
		finishReload();
		await vi.waitFor(() => expect(saveSkin).toHaveBeenCalledTimes(2));
		expect(saveSkin).toHaveBeenLastCalledWith("p1", 1, "s1", {
			main: false,
			hidden: false,
			mods: ["HD", "DT"]
		});
	});

	it("puts a toggle back when the save fails", async () => {
		saveSkin.mockRejectedValue(new Error("Nope"));
		render(SkinOptions, { skin: skin({}), player });
		await page.getByRole("button", { name: /Options for/ }).click();
		const hd = page.getByRole("button", { name: "HD" });
		await hd.click();
		await expect.element(hd).toHaveAttribute("aria-pressed", "false");
	});

	it("offers Remove from my profile only to the player themself", async () => {
		const { rerender } = render(SkinOptions, { skin: skin({}), player });
		await page.getByRole("button", { name: /Options for/ }).click();
		const remove = page.getByRole("button", { name: "Remove from my profile" });
		await expect.element(remove).not.toBeInTheDocument();
		await rerender({ skin: skin({}), player, removable: true });
		await expect.element(remove).toBeVisible();
	});
});
