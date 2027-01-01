import { page } from "$app/state";
import { request } from "$lib/api";
import type { OwnPageSettings, PlayerWithSkins } from "$lib/types";

/** You're on your own profile, which already has your page's data, color and theme. */
export function onOwnProfile(data: typeof page.data): boolean {
	if (data.page_look === undefined || !data.user) return false;
	return data.player?.osu_id === data.user.osu_id;
}

function settingsOf(player: PlayerWithSkins): OwnPageSettings {
	const { name, links = [], disabled_at } = player;
	return { name, links, disabled_at };
}

/** Your page's settings: from your profile when you're on it, fetched anywhere else. */
export function createOwnPage() {
	let fetched = $state.raw<OwnPageSettings | null>(null);
	let fetchFailed = $state(false);
	let latestLoad = 0;

	const value = $derived(onOwnProfile(page.data) ? settingsOf(page.data.player) : fetched);

	async function load() {
		if (onOwnProfile(page.data)) return;
		const thisLoad = ++latestLoad;
		fetchFailed = false;
		try {
			const next = await request<OwnPageSettings>("/api/me/page");
			// An older request that answers late must not overwrite a newer one.
			if (thisLoad === latestLoad) fetched = next;
		} catch {
			if (thisLoad === latestLoad) fetchFailed = true;
		}
	}

	async function reload() {
		const loadedBefore = latestLoad > 0;
		if (loadedBefore) await load();
	}

	return {
		get value() {
			return value;
		},
		/** True only when there's nothing to show. */
		get failed() {
			return fetchFailed && value === null;
		},
		load,
		reload
	};
}
