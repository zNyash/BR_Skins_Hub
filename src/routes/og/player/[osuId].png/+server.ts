import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { mainSkin, visibleSkins } from "$lib/meta";
import { osuAvatar } from "$lib/osu";
import { convex } from "$lib/server/convex";
import { fetchImage } from "$lib/server/og/fetch-image";
import { backgroundCandidates, playerCard } from "$lib/server/og/player-card";
import { pngResponse, renderPng } from "$lib/server/og/render";
import { ogPalette } from "$lib/theme-color";

const ONE_DAY = 86400;

async function firstImage(urls: string[]): Promise<string | null> {
	for (const url of urls) {
		const image = await fetchImage(url);
		if (image) return image;
	}
	return null;
}

export async function GET({ params }) {
	if (!/^\d+$/.test(params.osuId)) error(404, "Player not found");
	const player = await convex.query(api.players.get, { osu_id: Number(params.osuId) });
	if (!player) error(404, "Player not found");

	const [background, avatar] = await Promise.all([
		firstImage(backgroundCandidates(player)),
		fetchImage(osuAvatar(player.osu_id))
	]);
	const palette = ogPalette(player.hue ?? null);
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
	return pngResponse(await renderPng(card), ONE_DAY);
}
