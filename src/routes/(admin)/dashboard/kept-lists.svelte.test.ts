import { beforeEach, describe, expect, it, vi } from "vitest";
import { clearKeptCopies } from "$lib/kept-copy.svelte";
import { mergeDictionary } from "$lib/i18n/core";
import { dashboardLists, openDashboardLists } from "./kept-lists.svelte";
import { load } from "./+layout";

type Fetch = typeof globalThis.fetch;
const LISTS = { players: [{ _id: "p1" }], skins: [{ _id: "s1" }], ignored_models: [] };
const CATALOG = { devices: [{ _id: "d1" }], device_sync: null };
const isCatalog = (url: unknown) => String(url).includes("catalog");
const reply = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const answer: Fetch = async (url) => reply(isCatalog(url) ? CATALOG : LISTS);

const openLayout = (staff: boolean, fetch: Fetch) =>
	load({
		data: { staff, viewer: 1, layout: {} },
		fetch,
		depends: () => {},
		parent: async () => ({ dict: mergeDictionary("en", []), locale: "en" })
	} as never) as Promise<{ lists: typeof dashboardLists }>;

beforeEach(clearKeptCopies);

describe("the dashboard's lists", () => {
	it("open both at once", async () => {
		const fetch = vi.fn<Fetch>(() => new Promise(() => {}));
		void openDashboardLists(1, fetch);
		await expect
			.poll(() => fetch.mock.calls.map(([url]) => url).sort())
			.toEqual(["/api/dashboard/lists", "/api/devices/catalog"]);
	});

	it("are empty before they open, and hold both answers after", async () => {
		expect(dashboardLists.players).toEqual([]);
		const { lists } = await openLayout(true, answer);
		expect(lists.players).toEqual(LISTS.players);
		expect(lists.skins).toEqual(LISTS.skins);
		expect(lists.devices).toEqual(CATALOG.devices);
	});

	it("say so when the device catalog can't load", async () => {
		const fetch: Fetch = async (url) =>
			isCatalog(url) ? reply({ message: "down" }, 503) : reply(LISTS);
		await expect(openLayout(true, fetch)).rejects.toMatchObject({
			status: 503,
			body: { message: "Couldn't load the device catalog" }
		});
	});

	it("stay empty for someone with no dashboard role, even with a copy in the browser", async () => {
		await openLayout(true, answer);
		const fetch = vi.fn(answer);
		const { lists } = await openLayout(false, fetch);
		expect([lists.players, lists.skins, lists.devices, lists.ignored_models]).toEqual([
			[],
			[],
			[],
			[]
		]);
		expect(fetch).not.toHaveBeenCalled();
	});
});
