import { beforeEach, describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { PlayerWithSkins } from "$lib/types";
import { fakeOpenTab, fakePage, navigation } from "../__tests__/fake-page.svelte";
import { UNSAVED_GUARD } from "$lib/unsaved/context.svelte";
import { createUnsavedGuard, type UnsavedGuard } from "$lib/unsaved/guard.svelte";
import ProfileTabs from "./profile-tabs.svelte";

const { openTab } = vi.hoisted(() => ({ openTab: vi.fn() }));

vi.mock("$app/state", async () => ({
	page: (await import("../__tests__/fake-page.svelte")).fakePage
}));
vi.mock("$lib/page-url.svelte", async (original) => ({
	...(await original<typeof import("$lib/page-url.svelte")>()),
	openTab
}));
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

let guard: UnsavedGuard;

function show(props: Record<string, unknown>) {
	return render(ProfileTabs, {
		props: props as never,
		context: new Map([[UNSAVED_GUARD, guard]])
	});
}

beforeEach(() => {
	guard = createUnsavedGuard({
		tabSwitchKeepsDrafts: false
	});
	fakePage.url.searchParams.set("tab", "skins");
	navigation.cancelled = false;
	openTab.mockReset();
	openTab.mockImplementation(fakeOpenTab);
});

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const frame = () => new Promise((r) => requestAnimationFrame(() => r(null)));

function pointer(type: string, target: EventTarget, x: number, y: number) {
	target.dispatchEvent(
		new PointerEvent(type, {
			bubbles: true,
			cancelable: true,
			clientX: x,
			clientY: y,
			button: 0,
			pointerId: 1,
			pointerType: "mouse",
			isPrimary: true
		})
	);
}

/** Drags the first tab past the last one through the sortable, like a mouse would. */
async function dragFirstTabToEnd() {
	const items = [...document.querySelectorAll<HTMLElement>("[data-sortable-item]")];
	const from = items[0].getBoundingClientRect();
	const to = items[items.length - 1].getBoundingClientRect();
	const fx = from.left + from.width / 2;
	const fy = from.top + from.height / 2;
	const tx = to.right - 2;
	const ty = to.top + to.height / 2;
	pointer("pointerdown", items[0].querySelector("[data-sortable-handle]")!, fx, fy);
	for (let i = 1; i <= 6; i++) {
		pointer("pointermove", window, fx + ((tx - fx) * i) / 6, fy + ((ty - fy) * i) / 6);
		await frame();
	}
	await wait(100);
	pointer("pointerup", window, tx, ty);
	await wait(300);
}

describe("ProfileTabs", () => {
	it("stays on the current tab when the navigation is cancelled", async () => {
		navigation.cancelled = true; // e.g. "Keep editing" on the unsaved-changes prompt
		show({ player, isOwner: true, canEdit: true, editing: true });

		const skins = page.getByRole("tab", { name: /Skins/ });
		const about = page.getByRole("tab", { name: "About" });
		await about.click();

		expect(openTab).toHaveBeenCalledWith("about");
		await expect.element(skins).toHaveAttribute("aria-selected", "true");
		await expect.element(about).toHaveAttribute("aria-selected", "false");
	});

	it("shows the owner the visitor view until Edit is on, and remembers it", async () => {
		document.cookie = "profile_editing=0; path=/";
		show({ player, isOwner: true, canEdit: true });

		const toggle = page.getByRole("button", { name: "Edit" });
		await expect.element(toggle).toHaveAttribute("aria-pressed", "false");
		// Off: no empty tabs to fill in, no dragging, but the Settings button stays.
		await expect.element(page.getByRole("tab", { name: "About" })).not.toBeInTheDocument();
		await expect.element(page.getByRole("tab", { name: "Setup" })).not.toBeInTheDocument();
		await expect.element(page.getByRole("button", { name: "Settings" })).toBeVisible();
		for (const tab of page.getByRole("tab").elements()) {
			expect(tab.hasAttribute("data-sortable-handle")).toBe(false);
			expect(tab.querySelector("[data-tab-grip]")).toBeNull();
		}

		await toggle.click();
		const on = page.getByRole("button", { name: "Editing" });
		await expect.element(on).toHaveAttribute("aria-pressed", "true");
		await expect.element(page.getByRole("tab", { name: "Setup" })).toBeVisible();
		for (const tab of page.getByRole("tab").elements()) {
			expect(tab.querySelector("[data-tab-grip]")).not.toBeNull();
		}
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

	it("keeps a moved tab through a reload of the player", async () => {
		const view = show({ player, isOwner: true, canEdit: true, editing: true });

		await dragFirstTabToEnd();
		expect(guard.dirty).toBe(true);
		await view.rerender({ player: { ...player, tab_order: [...(player.tab_order ?? [])] } });
		expect(guard.dirty).toBe(true);
		guard.reset();
		expect(guard.dirty).toBe(false);
	});

	it("a moved tab doesn't follow the owner to another player's page", async () => {
		const view = show({ player, isOwner: true, canEdit: true, editing: true });

		await dragFirstTabToEnd();
		expect(guard.dirty).toBe(true);
		await view.rerender({
			player: { ...player, _id: "p2" } as unknown as PlayerWithSkins,
			isOwner: false,
			canEdit: false
		});
		expect(guard.dirty).toBe(false);
	});

	it("gives admins the toggle but not the Settings tab", async () => {
		show({ player, isOwner: false, canEdit: true });

		await page.getByRole("button", { name: "Edit" }).click();
		await expect.element(page.getByRole("tab", { name: "Setup" })).toBeVisible();
		await expect.element(page.getByRole("button", { name: "Settings" })).not.toBeInTheDocument();
		for (const tab of page.getByRole("tab").elements()) {
			expect(tab.hasAttribute("data-sortable-handle")).toBe(false);
			expect(tab.querySelector("[data-tab-grip]")).toBeNull();
		}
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
});
