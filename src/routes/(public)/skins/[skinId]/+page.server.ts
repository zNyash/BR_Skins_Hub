import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { convex } from "$lib/server/convex";
import { directDownloadUrl } from "$lib/server/drive";

export async function load({ params, depends }) {
	depends("app:skin:" + params.skinId);

	const skin = await convex.query(api.skins.get, { id: params.skinId });
	if (!skin) error(404, "Skin not found");

	// Drive files download in place; any other host may be a web page, so it opens in a new tab.
	const direct = directDownloadUrl(skin.download_url);
	return {
		skin: { ...skin, download_url: direct ?? skin.download_url },
		downloadInPlace: direct !== null
	};
}
