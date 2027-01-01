import { error } from "@sveltejs/kit";
import { api } from "$convex/_generated/api";
import { hasPermission } from "$lib/server/auth";
import { convex, queryAsServer } from "$lib/server/convex";
import { FIVE_MINUTES, browserCache } from "$lib/browser-cache";
import { cachedQuery } from "$lib/server/cache";
import { downloadCounts, withDownloads, withViews } from "$lib/server/counts";
import { tFor } from "$lib/i18n/server";
import { lookFromStored } from "$lib/look";
import { EDIT_MODE_COOKIE } from "./edit-mode";
import { bioIconNames, renderBio } from "$lib/bio/render";
import { bioPlainText } from "$lib/bio/plain";
import { clip } from "$lib/meta";
import { BIO_MAX } from "$lib/limits";

const escapeHtml = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
import { lucideIconData } from "@brskins/ui/lucide-icon";

export async function load({ params, depends, cookies, locals, setHeaders }) {
	depends("app:player:" + params.osuId, "app:requests");
	if (!locals.user) setHeaders(browserCache(FIVE_MINUTES));

	const osuId = Number(params.osuId);
	// The player on their own page gets it even while they've hidden it; everyone else doesn't.
	const found =
		locals.user?.osu_id === osuId
			? await queryAsServer(api.players.getOwn, { actor_osu_id: osuId })
			: await cachedQuery(api.players.get, { osu_id: osuId }, FIVE_MINUTES);
	if (!found) error(404, tFor(locals)("public.error.player_not_found"));
	// The player on their own page can add any of the site's skins, so they get the whole list,
	// and their pending skin requests. Visitors never get either.
	const isSelf = locals.user?.osu_id === found.osu_id;
	// Who added and edited the devices is for staff only, so it never joins the cached player.
	const deviceIds = Object.values(found.devices).map((d) => d._id);
	const showCredits = hasPermission(locals, "activity.credits") && deviceIds.length > 0;
	const [views, downloads, staffRoles, siteSkins, requests, deviceCredits] = await Promise.all([
		cachedQuery(api.players.viewsFor, { id: found._id }),
		downloadCounts(),
		convex.query(api.roles.staffRoles, {}),
		isSelf ? convex.query(api.skins.list, {}) : null,
		isSelf ? queryAsServer(api.skinRequests.mine, { actor_osu_id: found.osu_id }) : [],
		showCredits
			? queryAsServer(api.activity.deviceCredits, {
					actor_osu_id: locals.user!.osu_id,
					ids: deviceIds
				})
			: undefined
	]);
	const player = {
		...withViews(found, views),
		skins: found.skins.map((s) => withDownloads(s, downloads))
	};
	// The description is rendered here, so the page gets HTML and never ships the renderer.
	const description = found.description?.trim() ? found.description : null;
	const icons = description ? await lucideIconData(bioIconNames(description)) : {};
	let about_html: string | null = null;
	if (description) {
		try {
			about_html = renderBio(description, { icon: (name) => icons[name], t: tFor(locals) });
		} catch (e) {
			// A renderer bug shows the text as typed rather than failing the whole page.
			console.error("renderBio failed for player", osuId, e);
			about_html = `<div class="bio"><div style="white-space: pre-wrap">${escapeHtml(description)}</div></div>`;
		}
	}

	return {
		player,
		about_html,
		// The short line's stand-in when the player wrote only the long description.
		about_preview: description ? clip(bioPlainText(description), BIO_MAX) : null,
		// The staff badge comes from the person's role, never from the player's data.
		staff: staffRoles.find((r) => r.osu_id === player.osu_id)?.role ?? null,
		// The theme travels parsed, inside page_look; only what the credit needs comes with it.
		page_look: lookFromStored(player.hue, player.chroma_scale, player.theme?.json),
		page_theme: player.theme && {
			copyable: player.theme.copyable,
			copied_from_name: player.theme.copied_from_name,
			copied_from_osu_id: player.theme.copied_from_osu_id
		},
		site_skins: siteSkins?.map((s) => withDownloads(s, downloads)) ?? null,
		requests,
		...(deviceCredits && { device_credits: deviceCredits }),
		edit_mode: cookies.get(EDIT_MODE_COOKIE) === "1"
	};
}
