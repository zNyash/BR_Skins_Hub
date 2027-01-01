import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { FIVE_MINUTES } from "$lib/browser-cache";
import { cachedQuery } from "$lib/server/cache";
import { fetchImage } from "$lib/server/og/fetch-image";
import { h, pngResponse, renderPng } from "$lib/server/og/render";
import { siteCard } from "$lib/server/og/site-card";
import { ogPalette } from "$lib/theme-color";

// An hour, not a day: a deleted or edited player or skin shouldn't keep its old card for long.
const ONE_HOUR = 3600;

// The skin's first screenshot, served from here so any host (or a Drive download link) works in
// embeds, and a missing or broken one becomes the site image instead of a blank card.
export async function GET({ params }) {
	const skin = await cachedQuery(api.skins.get, { id: params.skinId }, FIVE_MINUTES);
	if (!skin) error(404, "Skin not found");

	const shot = skin.preview_images[0] ? await fetchImage(skin.preview_images[0]) : null;
	const card = shot
		? h("img", { src: shot, style: { width: "100%", height: "100%", objectFit: "cover" } })
		: siteCard(ogPalette(null));
	// A screenshot that failed to load is retried in a few minutes rather than a day.
	const fellBack = skin.preview_images.length > 0 && !shot;
	return pngResponse(await renderPng(card), fellBack ? FIVE_MINUTES : ONE_HOUR);
}
