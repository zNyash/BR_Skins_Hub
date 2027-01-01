import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { mutateAsServer } from "$lib/server/convex";
import { FIVE_MINUTES, browserCache } from "$lib/browser-cache";
import { cachedQuery, clearCache } from "$lib/server/cache";
import { downloadCounts, withDownloads } from "$lib/server/counts";
import { directDownloadUrl, driveFileSize } from "$lib/server/drive";
import { tFor } from "$lib/i18n/server";
import { sourceName, sourcesOf } from "$convex/lib/sources";
import { moreFromPlayers } from "./skin-page";

export async function load({ params, depends, locals, setHeaders }) {
	depends("app:skin:" + params.skinId);
	if (!locals.user) setHeaders(browserCache(FIVE_MINUTES));

	const found = await cachedQuery(api.skins.get, { id: params.skinId }, FIVE_MINUTES);
	if (!found) error(404, tFor(locals)("public.error.skin_not_found"));
	const [downloads, authorLinks, allSkins, allDownloads] = await Promise.all([
		cachedQuery(api.skins.downloadsFor, { id: found._id }),
		cachedQuery(api.skins.authorLinks, {}, FIVE_MINUTES),
		cachedQuery(api.skins.listWithPlayers, {}),
		downloadCounts()
	]);
	// The author is free text; names in it that are players on the site link to them.
	const author_parts = found.author
		? (authorLinks.find((a) => a.id === found._id)?.parts ?? [{ text: found.author }])
		: [];
	const skin = { ...withDownloads(found, downloads), author_parts };

	// The first visit after an upload (or a link change) asks Drive for each missing size and keeps it.
	const links = [...sourcesOf(skin), ...(skin.extras ? [skin.extras] : [])];
	const looked = await Promise.all(
		links.map(async (s) => (s.size === undefined ? await driveFileSize(s.url) : null))
	);
	const sizes = links.flatMap((s, i) => {
		const size = looked[i];
		return size === null || size === undefined ? [] : [{ url: s.url, size }];
	});
	if (sizes.length > 0) {
		await mutateAsServer(api.skins.setSourceSizes, { id: skin._id, sizes })
			// The cached skin still lacks the sizes; without this every visit would ask Drive again.
			.then(clearCache)
			.catch((e) => console.error("[skins] failed to save the sizes", e));
	}

	// Drive files download in place; any other host may be a web page, so it opens in a new tab.
	const shown = links.map((s, i) => {
		const direct = directDownloadUrl(s.url);
		return {
			url: direct ?? s.url,
			size: s.size ?? looked[i] ?? undefined,
			name: sourceName(s.url),
			in_place: direct !== null
		};
	});
	const extras = skin.extras ? shown.pop() : undefined;

	// Cards only need who uses the skin, not whole player records.
	const more_from = moreFromPlayers(
		found._id,
		allSkins.map((s) => withDownloads(s, allDownloads))
	).map(({ players, ...other }) => ({
		...other,
		players: players.filter((p) => !p.hidden).map((p) => ({ osu_id: p.osu_id, name: p.name }))
	}));
	// The same for this skin's own players: the chips need a face and a link.
	const players = skin.players.map(({ _id, osu_id, name, hue }) => ({ _id, osu_id, name, hue }));
	return { skin: { ...skin, players, sources: shown, extras }, more_from };
}
