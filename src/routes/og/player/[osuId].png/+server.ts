import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { FIVE_MINUTES } from "$lib/browser-cache";
import { mainSkin, visibleSkins } from "$lib/meta";
import { osuAvatar } from "$lib/osu";
import { cachedQuery } from "$lib/server/cache";
import { fetchImage } from "$lib/server/og/fetch-image";
import { backgroundCandidates, playerCard } from "$lib/server/og/player-card";
import { pngResponse, renderPng } from "$lib/server/og/render";
import { lookFromStored } from "$lib/look";
import { ogPalette } from "$lib/theme-color";

// An hour, not a day: a deleted or edited player or skin shouldn't keep its old card for long.
const ONE_HOUR = 3600;
// All the backgrounds share one budget, so a hanging host can't stack its timeout per candidate.
const BACKGROUND_BUDGET_MS = 4000;

async function firstImage(urls: string[]): Promise<{ image: string | null; index: number }> {
	const deadline = Date.now() + BACKGROUND_BUDGET_MS;
	for (const [index, url] of urls.entries()) {
		const left = deadline - Date.now();
		if (left <= 0) break;
		const image = await fetchImage(url, left);
		if (image) return { image, index };
	}
	return { image: null, index: -1 };
}

export async function GET({ params }) {
	if (!/^\d+$/.test(params.osuId)) error(404, "Player not found");
	const player = await cachedQuery(api.players.get, { osu_id: Number(params.osuId) }, FIVE_MINUTES);
	if (!player) error(404, "Player not found");

	const candidates = backgroundCandidates(player);
	const [{ image: background, index }, avatar] = await Promise.all([
		firstImage(candidates),
		fetchImage(osuAvatar(player.osu_id))
	]);
	// Same look the profile page shows: their theme, or the site colors at their hue.
	const palette = ogPalette(lookFromStored(player.hue, player.chroma_scale, player.theme?.json));
	const card = playerCard(
		{
			name: player.name,
			skinCount: visibleSkins(player).length,
			mainSkin: mainSkin(player)?.name ?? null,
			avatar,
			background,
			// A banner image's own color can't be read without decoding it; the player's accent stands in.
			bannerColor: palette.accent
		},
		palette
	);
	// A fallback drawn because a host was slow or down is only kept a few minutes, so the real image
	// shows up in the next share instead of a day later.
	const fellBack = (candidates.length > 0 && index !== 0) || avatar === null;
	return pngResponse(await renderPng(card), fellBack ? FIVE_MINUTES : ONE_HOUR);
}
