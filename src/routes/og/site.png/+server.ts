import { ogPalette } from "$lib/theme-color";
import { pngResponse, renderPng } from "$lib/server/og/render";
import { siteCard } from "$lib/server/og/site-card";

// Only changes on deploy.
const MAX_AGE = 604800;

export async function GET() {
	return pngResponse(await renderPng(siteCard(ogPalette(null))), MAX_AGE);
}
