import { beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { PlayerWithSkins } from "$lib/types";
import { fakeOpenTab, fakePage, navigation } from "../fake-page.svelte";
import { UNSAVED_GUARD } from "$lib/unsaved/context.svelte";
import { createUnsavedGuard, type UnsavedGuard } from "$lib/unsaved/guard.svelte";
import ProfileTabs from "./profile-tabs.svelte";

const { openTab } = vi.hoisted(() => ({ openTab: vi.fn() }));

vi.mock("$app/state", async () => ({ page: (await import("../fake-page.svelte")).fakePage }));
vi.mock("../open-tab", () => ({ openTab }));
// The router isn't running: the search's debounced ?q= write has nowhere to go.
vi.mock("$app/navigation", async (original) => ({
	...(await original<typeof import("$app/navigation")>()),
	replaceState: vi.fn()
}));

const player = {
	_id: "p1",
	osu_id: 1,
	name: "Tester",
	description: "",
	tab_order: ["skins", "about", "setup"],
	skins: []
} as unknown as PlayerWithSkins;
// A second tab for visitors, so the tab bar shows.
const withAbout = { ...player, description: "About me" } as PlayerWithSkins;

let guard: UnsavedGuard;

function show(props: Record<string, unknown>) {
	return render(ProfileTabs, {
		props: props as never,
		context: new Map([[UNSAVED_GUARD, guard]])
	});
}

beforeEach(() => {
	guard = createUnsavedGuard({
		tabSwitchKeepsDrafts: false,
		confirm: async () => true,
		redo: async () => {}
	});
	fakePage.url.searchParams.set("tab", "skins");
	navigation.cancelled = false;
	openTab.mockReset();
	openTab.mockImplementation(fakeOpenTab);
});

describe("ProfileTabs", () => {
	it("tab triggers stay sortable and follow ?tab=", async () => {
		show({ player, isOwner: true, canEdit: true, editing: true });

		const skins = page.getByRole("tab", { name: /Skins/ });
		const about = page.getByRole("tab", { name: "About" });
		const setup = page.getByRole("tab", { name: "Setup" });
		await expect.element(skins).toHaveAttribute("aria-selected", "true");

		// Each stored tab is a sortable item (its wrapper, so animate:flip can sit on it) and the
		// owner drags it by the trigger itself.
		for (const tab of [skins, about, setup]) {
			const el = tab.element();
			expect(el.closest("[data-sortable-item]")).not.toBeNull();
			expect(el.hasAttribute("data-sortable-handle")).toBe(true);
		}
		const settings = page.getByRole("tab", { name: "Settings" }).element();
		expect(settings.closest("[data-sortable-item]")).toBeNull();

		await about.click();
		expect(openTab).toHaveBeenCalledWith("about", "");
		expect(fakePage.url.searchParams.get("tab")).toBe("about");
		await expect.element(about).toHaveAttribute("aria-selected", "true");
		await expect.element(skins).toHaveAttribute("aria-selected", "false");
	});

	it("keeps the search just typed when switching tabs", async () => {
		// Only the call matters here; this stub player has no setup to draw.
		navigation.cancelled = true;
		show({ player, isOwner: true, canEdit: true, editing: true });

		// No pause after typing: the debounced ?q= write hasn't happened yet.
		await page.getByPlaceholder("Search skins").fill("whitecat");
		await page.getByRole("tab", { name: "Setup" }).click();
		expect(openTab).toHaveBeenCalledWith("setup", "whitecat");
	});

	it("stays on the current tab when the navigation is cancelled", async () => {
		navigation.cancelled = true; // e.g. "Keep editing" on the unsaved-changes prompt
		show({ player, isOwner: true, canEdit: true, editing: true });

		const skins = page.getByRole("tab", { name: /Skins/ });
		const about = page.getByRole("tab", { name: "About" });
		await about.click();

		expect(openTab).toHaveBeenCalledWith("about", "");
		await expect.element(skins).toHaveAttribute("aria-selected", "true");
		await expect.element(about).toHaveAttribute("aria-selected", "false");
	});

	it("gives visitors no drag handles", async () => {
		show({ player: withAbout, isOwner: false, canEdit: false });

		const skins = page.getByRole("tab", { name: /Skins/ });
		await expect.element(skins).toBeVisible();
		for (const tab of page.getByRole("tab").elements()) {
			expect(tab.hasAttribute("data-sortable-handle")).toBe(false);
		}
	});

	it("shows the owner the visitor view until Edit is on, and remembers it", async () => {
		document.cookie = "profile_editing=0; path=/";
		show({ player, isOwner: true, canEdit: true });

		const toggle = page.getByRole("button", { name: "Edit" });
		await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
		// Off: no empty tabs to fill in, no dragging, but Settings stays.
		await expect.element(page.getByRole("tab", { name: "About" })).not.toBeInTheDocument();
		await expect.element(page.getByRole("tab", { name: "Setup" })).not.toBeInTheDocument();
		await expect.element(page.getByRole("tab", { name: "Settings" })).toBeVisible();
		for (const tab of page.getByRole("tab").elements()) {
			expect(tab.hasAttribute("data-sortable-handle")).toBe(false);
		}

		await toggle.click();
		const on = page.getByRole("button", { name: "Editing" });
		await expect.element(on).toHaveAttribute("aria-pressed", "true");
		await expect.element(page.getByRole("tab", { name: "Setup" })).toBeVisible();
		await expect.element(page.getByRole("tab", { name: "About" })).toBeVisible();
		expect(document.cookie).toContain("profile_editing=1");
	});

	it("turning Edit off with unsaved changes shakes the bar instead", async () => {
		show({ player, isOwner: true, canEdit: true, editing: true });
		guard.add({ isDirty: () => true, reset: () => {}, save: async () => {} });

		await page.getByRole("button", { name: "Editing" }).click();
		await expect
			.element(page.getByRole("button", { name: "Editing" }))
			.toHaveAttribute("aria-pressed", "true");
		expect(guard.shakes).toBe(1);
	});

	it("turning Edit off with nothing changed turns it off", async () => {
		show({ player, isOwner: true, canEdit: true, editing: true });

		await page.getByRole("button", { name: "Editing" }).click();
		await expect
			.element(page.getByRole("button", { name: "Edit" }))
			.toHaveAttribute("aria-pressed", "false");
	});

	it("moving a tab waits for the bar instead of saving", async () => {
		const fetch = vi.spyOn(globalThis, "fetch");
		fakePage.url.searchParams.set("tab", "settings");
		show({ player, isOwner: true, canEdit: true, editing: true });

		await page.getByRole("button", { name: "Move About down" }).click();
		expect(guard.dirty).toBe(true);
		expect(fetch).not.toHaveBeenCalled();
		fetch.mockRestore();
	});

	it("keeps a moved tab through a reload of the player", async () => {
		fakePage.url.searchParams.set("tab", "settings");
		const view = show({ player, isOwner: true, canEdit: true, editing: true });

		await page.getByRole("button", { name: "Move About down" }).click();
		await view.rerender({ player: { ...player, tab_order: [...(player.tab_order ?? [])] } });
		expect(guard.dirty).toBe(true);
		guard.reset();
		expect(guard.dirty).toBe(false);
	});

	it("picking a color previews it and waits for the bar", async () => {
		const fetch = vi.spyOn(globalThis, "fetch");
		fakePage.url.searchParams.set("tab", "settings");
		show({ player, isOwner: true, canEdit: true, editing: true });

		await page.getByRole("radio").nth(3).click();
		expect(guard.dirty).toBe(true);
		expect(fetch).not.toHaveBeenCalled();
		guard.reset();
		expect(guard.dirty).toBe(false);
		fetch.mockRestore();
	});

	it("a moved tab doesn't follow the owner to another player's page", async () => {
		fakePage.url.searchParams.set("tab", "settings");
		const view = show({ player, isOwner: true, canEdit: true, editing: true });

		await page.getByRole("button", { name: "Move About down" }).click();
		await view.rerender({
			player: { ...player, _id: "p2" } as unknown as PlayerWithSkins,
			isOwner: false,
			canEdit: false
		});
		expect(guard.dirty).toBe(false);
	});

	it("a player with no saved color can pick red", async () => {
		fakePage.url.searchParams.set("tab", "settings");
		show({ player, isOwner: true, canEdit: true, editing: true });

		await page.getByRole("radio", { name: "Hue 0", exact: true }).click();
		expect(guard.dirty).toBe(true);
		guard.reset();
	});

	it("gives admins the toggle but not the Settings tab", async () => {
		show({ player, isOwner: false, canEdit: true });

		await page.getByRole("button", { name: "Edit" }).click();
		await expect.element(page.getByRole("tab", { name: "Setup" })).toBeVisible();
		await expect.element(page.getByRole("tab", { name: "Settings" })).not.toBeInTheDocument();
		for (const tab of page.getByRole("tab").elements()) {
			expect(tab.hasAttribute("data-sortable-handle")).toBe(false);
		}
	});

	it("hides the tab bar when visitors only have the Skins tab", async () => {
		show({ player, isOwner: false, canEdit: false });

		await expect.element(page.getByPlaceholder("Search skins")).toBeVisible();
		await expect.element(page.getByRole("tablist")).not.toBeInTheDocument();
	});

	it("gives visitors no toggle", async () => {
		show({ player: withAbout, isOwner: false, canEdit: false });

		await expect.element(page.getByRole("tab", { name: /Skins/ })).toBeVisible();
		await expect.element(page.getByRole("button", { name: /Edit/ })).not.toBeInTheDocument();
	});

	it("gives the owner a drag handle per skin in edit mode, on the Custom order only", async () => {
		const skin = (id: string, order: number) => ({
			_id: id,
			_creationTime: 0,
			name: `Skin ${id}`,
			preview_images: [],
			download_count: 0,
			main: false,
			mods: [],
			others: [],
			hidden: false,
			order
		});
		const withSkins = {
			...player,
			skins: [skin("a", 0), skin("b", 1)]
		} as unknown as PlayerWithSkins;

		show({ player: withSkins, isOwner: true, canEdit: true, editing: true });
		await expect
			.element(page.getByRole("button", { name: "Drag Skin a to reorder" }))
			.toBeVisible();
		expect(page.getByRole("button", { name: /to reorder/ }).elements()).toHaveLength(2);

		// A search hides the handles: a filtered list has no place in the full order.
		await page.getByPlaceholder("Search skins").fill("Skin a");
		await expect
			.element(page.getByRole("button", { name: "Drag Skin a to reorder" }))
			.not.toBeInTheDocument();
		await expect.element(page.getByText(/to drag skins/)).toBeVisible();
	});

	it("reads ?q= on the Skins tab and hides drag handles for a sorted query", async () => {
		const skin = (id: string, order: number) => ({
			_id: id,
			_creationTime: 0,
			name: `Skin ${id}`,
			preview_images: [],
			download_count: 0,
			main: false,
			mods: [],
			others: [],
			hidden: false,
			order
		});
		const withSkins = {
			...player,
			skins: [skin("a", 0), skin("b", 1)]
		} as unknown as PlayerWithSkins;
		// useUrlQuery reads the real address bar, so set that rather than the faked page.url.
		const before = location.pathname + location.search;
		history.replaceState(null, "", "?tab=skins&q=sort:name");
		try {
			show({ player: withSkins, isOwner: true, canEdit: true, editing: true });
			await expect.element(page.getByText(/to drag skins/)).toBeVisible();
			expect(page.getByRole("button", { name: /to reorder/ }).elements()).toHaveLength(0);
		} finally {
			history.replaceState(null, "", before);
		}
	});

	it("gives visitors no skin handles", async () => {
		const withSkins = {
			...player,
			skins: [
				{
					_id: "a",
					_creationTime: 0,
					name: "A",
					preview_images: [],
					download_count: 0,
					main: false,
					mods: [],
					others: [],
					hidden: false,
					order: 0
				}
			]
		} as unknown as PlayerWithSkins;
		show({ player: withSkins, isOwner: false, canEdit: false });

		await expect.element(page.getByText("A", { exact: true })).toBeVisible();
		await expect.element(page.getByRole("button", { name: /to reorder/ })).not.toBeInTheDocument();
	});
});
