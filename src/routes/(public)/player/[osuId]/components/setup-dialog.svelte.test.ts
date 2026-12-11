import { describe, expect, it, vi } from "vitest";
import { page } from "vitest/browser";
import { render } from "vitest-browser-svelte";
import type { PlayerWithSkins } from "$lib/types";
import { UNSAVED_GUARD } from "$lib/unsaved/context.svelte";
import { createUnsavedGuard } from "$lib/unsaved/guard.svelte";
import SetupDialog from "./setup-dialog.svelte";

vi.mock("$lib/setup/device-catalog", () => ({ loadDevices: async () => [] }));

const player = {
	_id: "p1",
	osu_id: 1,
	setup: {},
	devices: {}
} as unknown as PlayerWithSkins;

describe("SetupDialog", () => {
	it("asks before a navigation throws its edits away", async () => {
		const confirm = vi.fn(async () => false);
		const guard = createUnsavedGuard({
			tabSwitchKeepsDrafts: false,
			confirm,
			redo: async () => {}
		});
		render(SetupDialog, {
			props: { player, card: "monitor", onClose: () => {} },
			context: new Map([[UNSAVED_GUARD, guard]])
		});

		await page.getByLabelText("Refresh rate").fill("240");
		const cancel = vi.fn();
		guard.handle({
			type: "popstate",
			from: new URL("http://x/p"),
			to: new URL("http://x/"),
			cancel
		});

		expect(cancel).toHaveBeenCalled();
		await vi.waitFor(() => expect(confirm).toHaveBeenCalledTimes(1));
		expect(guard.shakes).toBe(0);
	});
});
