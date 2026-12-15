import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { convex, mutateAsServer } from "$lib/server/convex";
import { withDownloads } from "$lib/server/counts";
import { directDownloadUrl, driveFileSize } from "$lib/server/drive";
import { tFor } from "$lib/i18n/server";

export async function load({ params, depends, locals }) {
	depends("app:skin:" + params.skinId);

	const found = await convex.query(api.skins.get, { id: params.skinId });
	if (!found) error(404, tFor(locals)("public.error.skin_not_found"));
	const [downloads, authorLinks] = await Promise.all([
		convex.query(api.skins.downloadsFor, { id: found._id }),
		convex.query(api.skins.authorLinks, {})
	]);
	// The author is free text; names in it that are players on the site link to them.
	const author_parts = found.author
		? (authorLinks.find((a) => a.id === found._id)?.parts ?? [{ text: found.author }])
		: [];
	const skin = { ...withDownloads(found, downloads), author_parts };

	// The first visit after an upload (or a link change) asks Drive for the size and keeps it.
	let download_size = skin.download_size;
	if (download_size === undefined) {
		download_size = (await driveFileSize(skin.download_url)) ?? undefined;
		if (download_size !== undefined) {
			await mutateAsServer(api.skins.setDownloadSize, {
				id: skin._id,
				download_url: skin.download_url,
				size: download_size
			}).catch((e) => console.error("[skins] failed to save the size", e));
		}
	}

	// Drive files download in place; any other host may be a web page, so it opens in a new tab.
	const direct = directDownloadUrl(skin.download_url);
	return {
		skin: { ...skin, download_size, download_url: direct ?? skin.download_url },
		downloadInPlace: direct !== null
	};
}
