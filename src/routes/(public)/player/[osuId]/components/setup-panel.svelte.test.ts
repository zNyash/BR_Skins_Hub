import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { PlayerWithSkins } from "$lib/types";
import { UNSAVED_GUARD } from "$lib/unsaved/context.svelte";
import { createUnsavedGuard } from "$lib/unsaved/guard.svelte";

const request = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("$lib/api", async (original) => ({
	...(await original<typeof import("$lib/api")>()),
	request
}));
vi.mock("$lib/setup/device-catalog", () => ({ loadDevices: async () => [] }));

import SetupPanel from "./setup-panel.svelte";

// Rendered without the root layout, so the page carries no dictionary.
Object.assign(appPage.data, { locale: "en", dict: mergeDictionary("en", []) });

const player = {
	_id: "p1",
	osu_id: 1,
	setup: { mouse: { model: "G Pro", dpi: 800 } },
	devices: {}
} as unknown as PlayerWithSkins;

function mount(editing: boolean) {
	const guard = createUnsavedGuard({
		tabSwitchKeepsDrafts: false
	});
	const screen = render(SetupPanel, {
		props: { player, editing },
		context: new Map([[UNSAVED_GUARD, guard]])
	});
	return { guard, ...screen };
}

describe("SetupPanel in place", () => {
	it("Edit on shows each card's editor and Add prompts for empty ones", async () => {
		mount(true);
		await expect.element(page.getByRole("heading", { name: "Mouse" })).toBeVisible();
		await expect.element(page.getByLabelText("DPI")).toHaveValue(800);
		await expect.element(page.getByRole("button", { name: "Add keyboard…" })).toBeVisible();
	});

	it("a change makes the page dirty; Save sends one PATCH per changed card", async () => {
		request.mockClear();
		const { guard } = mount(true);
		await page.getByLabelText("DPI").fill("1600");
		await page.getByRole("button", { name: "Add monitor…" }).click();
		await page.getByLabelText("Refresh rate").fill("240");
		expect(guard.dirty).toBe(true);
		await guard.save();
		const bodies = request.mock.calls.map((call) => (call as unknown[])[1]);
		expect(bodies).toContainEqual({
			method: "PATCH",
			body: { mouse: { model: "G Pro", dpi: 1600 } }
		});
		expect(bodies).toContainEqual({ method: "PATCH", body: { monitor: { refresh_hz: 240 } } });
		expect(request).toHaveBeenCalledTimes(2);
	});

	it("clearing the main-input mouse also clears main input", async () => {
		request.mockClear();
		const main = { ...player, setup: { ...player.setup, main_input: "mouse" } } as PlayerWithSkins;
		const guard = createUnsavedGuard({
			tabSwitchKeepsDrafts: false
		});
		render(SetupPanel, {
			props: { player: main, editing: true },
			context: new Map([[UNSAVED_GUARD, guard]])
		});
		await page.getByRole("button", { name: "Clear" }).click();
		await guard.save();
		const bodies = request.mock.calls.map(
			(call) => ((call as unknown[])[1] as { body: unknown }).body
		);
		expect(bodies).toContainEqual({ mouse: null });
		expect(bodies).toContainEqual({ main_input: null });
	});
});

describe("tablet card tiles", () => {
	const tablet = { full_w: 152, full_h: 95, area_w: 70, area_h: 39.38 };
	const monitor = { res_w: 1920, res_h: 1080 };

	function mountSetup(setup: PlayerWithSkins["setup"]) {
		const shown = { ...player, setup } as PlayerWithSkins;
		const guard = createUnsavedGuard({ tabSwitchKeepsDrafts: false });
		return render(SetupPanel, {
			props: { player: shown, editing: false },
			context: new Map([[UNSAVED_GUARD, guard]])
		});
	}
	const label = (text: string) => page.getByText(text, { exact: true });

	it("shows Tablet used, Speed and Shape instead of Area", async () => {
		mountSetup({ tablet, monitor });
		await expect.element(label("Tablet used")).toBeVisible();
		await expect.element(page.getByText("19.1")).toBeVisible();
		await expect.element(label("Pixels per mm")).toBeVisible();
		await expect.element(label("Same as the screen")).toBeVisible();
		await expect.element(label("Area")).not.toBeInTheDocument();
	});

	it("leaves out Speed and Shape without a monitor resolution", async () => {
		mountSetup({ tablet });
		await expect.element(label("Tablet used")).toBeVisible();
		await expect.element(label("Speed")).not.toBeInTheDocument();
		await expect.element(label("Shape")).not.toBeInTheDocument();
	});

	it("keeps Shape out of the tall slot, and puts speed under the drawing instead of a tile", async () => {
		const { container } = mountSetup({ tablet, monitor, mouse: { dpi: 800 } });
		await expect.element(label("Tablet used")).toBeVisible();
		await expect.element(label("Shape")).not.toBeInTheDocument();
		await expect.element(label("Pixels per mm")).not.toBeInTheDocument();
		const line = () => container.querySelector("[data-speed-line]");
		expect(line()?.textContent?.replace(/\s+/g, " ").trim()).toBe("Speed 27.4 px/mm");
		expect(line()?.getAttribute("title")).toBe("Pixels per mm");
	});

	it("leaves out the tile row when there's nothing to put in it", async () => {
		const areaOnly = { area_w: 70, area_h: 39.38 };
		const { container } = mountSetup({ tablet: areaOnly, monitor, mouse: { dpi: 800 } });
		await expect.element(label("DPI")).toBeVisible();
		const card = container.querySelector('[data-card="tablet"]')!;
		expect(card.querySelector(".flex-wrap.gap-3")).toBeNull();
	});

	it("has no speed line without a monitor resolution", async () => {
		const { container } = mountSetup({ tablet, mouse: { dpi: 800 }, monitor: { refresh_hz: 240 } });
		await expect.element(label("Tablet used")).toBeVisible();
		expect(container.querySelector("[data-speed-line]")).toBeNull();
	});

	it("splits the speed when across and down differ", async () => {
		mountSetup({ tablet: { ...tablet, area_w: 58, area_h: 45.24 }, monitor });
		await expect.element(page.getByText("33.1 · 23.9")).toBeVisible();
		await expect.element(label("Pixels per mm, across · down")).toBeVisible();
		await expect.element(label("Screen is 1.78 : 1")).toBeVisible();
	});

	it("says the area is past the edge instead of a share", async () => {
		mountSetup({ tablet: { ...tablet, area_w: 170, area_h: 50 } });
		await expect.element(label("Past the edge")).toBeVisible();
	});
});

describe("tablet editor", () => {
	it("flips the area for the other hand", async () => {
		const tablet = { full_w: 152, full_h: 95, area_w: 70, area_h: 39, center_x: 100, center_y: 60 };
		const shown = { ...player, setup: { tablet } } as PlayerWithSkins;
		const guard = createUnsavedGuard({ tabSwitchKeepsDrafts: false });
		render(SetupPanel, {
			props: { player: shown, editing: true },
			context: new Map([[UNSAVED_GUARD, guard]])
		});
		await page.getByRole("button", { name: "Flip for left hand" }).click();
		await expect.element(page.getByLabelText("Rotation")).toHaveValue(180);
		await expect.element(page.getByLabelText("Centre X")).toHaveValue(52);
		await expect.element(page.getByLabelText("Centre Y")).toHaveValue(35);
		expect(guard.dirty).toBe(true);
	});
});
