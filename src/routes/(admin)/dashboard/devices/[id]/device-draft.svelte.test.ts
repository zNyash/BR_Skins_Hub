import { flushSync } from "svelte";
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { english } from "$lib/i18n/english";
import { clearKeptCopies } from "$lib/kept-copy.svelte";
import type { Device } from "$lib/types";
import { dashboardLists, openDashboardLists } from "../../kept-lists.svelte";
import { createDeviceDraft } from "./device-draft.svelte";

vi.mock("$lib/i18n/t.svelte", () => ({ t: english }));
// It needs a component around it, and nothing is uploaded here.
vi.mock("$lib/uploadthing", () => ({ createImageUploader: () => vi.fn() }));

const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

/** A server with one device. `catalogDown` makes only the reads of the device list fail. */
function fakeServer() {
	const state = { device: { _id: "d1", name: "Old name", type: "mouse" }, catalogDown: false };
	const answer: typeof fetch = async (url, options) => {
		if (options?.method === "PATCH") {
			state.device = { ...state.device, ...JSON.parse(String(options.body)) };
			return new Response(null, { status: 204 });
		}
		if (!String(url).includes("catalog"))
			return reply({ players: [], skins: [], ignored_models: [] });
		if (state.catalogDown) return reply({ message: "down" }, 500);
		return reply({ devices: [state.device], device_sync: null });
	};
	return { state, answer };
}

beforeEach(clearKeptCopies);
afterEach(() => vi.unstubAllGlobals());

it("keeps a saved device's edits when the reload fails, so the next save can't undo them", async () => {
	const { state, answer } = fakeServer();
	vi.stubGlobal("fetch", answer);
	await openDashboardLists(1, answer);
	let editor!: ReturnType<typeof createDeviceDraft>;
	const stop = $effect.root(() => {
		editor = createDeviceDraft(
			() => dashboardLists.devices[0] as Device,
			() => false
		);
	});
	flushSync();

	editor.draft.name = "New name";
	state.catalogDown = true;
	await expect(editor.save()).rejects.toThrow(/^Saved, but/);
	expect(editor.draft.name).toBe("New name");

	state.catalogDown = false;
	editor.draft.type = "keyboard";
	await editor.save();
	expect(state.device).toMatchObject({ name: "New name", type: "keyboard" });
	expect(editor.isDirty()).toBe(false);
	stop();
});
