import { invalidate } from "$app/navigation";
import { isHttpError } from "@sveltejs/kit";
import type { Doc } from "$convex/_generated/dataModel";
import { keepCopy } from "$lib/kept-copy.svelte";
import { DASHBOARD_LISTS_URL } from "$lib/paths";
import type { DashboardLists, Device } from "$lib/types";

// The dashboard's lists, shown from the browser's copy first and refreshed behind it. They're
// state, not load() data: refreshing them with invalidate() would cancel a click made meanwhile.

type Catalog = { devices: Device[]; device_sync: Doc<"deviceSync"> | null };
type Lists = DashboardLists & Catalog;

const lists = keepCopy<DashboardLists>(DASHBOARD_LISTS_URL);
// On its own, so saving a device doesn't read every player and skin again.
const catalog = keepCopy<Catalog>("/api/devices/catalog");

/** For someone with no dashboard role, like a Translator. */
export const NO_LISTS: Lists = {
	players: [],
	skins: [],
	ignored_models: [],
	devices: [],
	device_sync: null
};

/** Reactive; empty until openDashboardLists is done. */
export const dashboardLists: Lists = {
	get players() {
		return lists.value?.players ?? NO_LISTS.players;
	},
	get skins() {
		return lists.value?.skins ?? NO_LISTS.skins;
	},
	get ignored_models() {
		return lists.value?.ignored_models ?? NO_LISTS.ignored_models;
	},
	get devices() {
		return catalog.value?.devices ?? NO_LISTS.devices;
	},
	get device_sync() {
		return catalog.value?.device_sync ?? NO_LISTS.device_sync;
	}
};

export class CatalogFailed extends Error {
	constructor(readonly status: number) {
		super("The device catalog couldn't load");
	}
}

export async function openDashboardLists(viewer: number, fetch: typeof globalThis.fetch) {
	await Promise.all([
		lists.open(viewer, fetch),
		catalog.open(viewer, fetch).catch((e) => {
			throw new CatalogFailed(isHttpError(e) ? e.status : 500);
		})
	]);
}

/** After a write to players, skins or ignored models that can't change the open editor's item. */
export const reloadLists = () => lists.reload();

/** After a write to devices. Says whether the fresh list landed. */
export const reloadDevices = () => catalog.reload();

/** After a write the open editor has to show too: the lists and its player or skin. */
export async function reloadDashboard() {
	await Promise.all([lists.reload(), invalidate("app:dashboard-item")]);
}
