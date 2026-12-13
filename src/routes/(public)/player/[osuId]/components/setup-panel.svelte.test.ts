import { page as appPage } from "$app/state";
import { mergeDictionary } from "$lib/i18n/core";
import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { PlayerWithSkins } from "$lib/types";
import { UNSAVED_GUARD } from "$lib/unsaved/context.svelte";
import { createUnsavedGuard } from "$lib/unsaved/guard.svelte";

const request = vi.hoisted(() => vi.fn(async () => undefined));
vi.mock("$lib/api", () => ({ request }));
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

	it("opening an Add prompt shows that editor until Edit goes off", async () => {
		const { rerender } = mount(true);
		await page.getByRole("button", { name: "Add keyboard…" }).click();
		await expect.element(page.getByRole("heading", { name: "Keyboard" })).toBeVisible();
		await rerender({ player, editing: false });
		await expect.element(page.getByRole("heading", { name: "Keyboard" })).not.toBeInTheDocument();
		await expect.element(page.getByLabelText("DPI")).not.toBeInTheDocument();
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
