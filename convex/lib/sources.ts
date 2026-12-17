import { v } from "convex/values";
import { directDriveLink } from "./links";

/** One place a skin's .osk can be downloaded from. The first of a skin's sources is the main one. */
export type Source = { url: string; size?: number };

/** `size` is the .osk's bytes, only for Drive files, looked up the first time the page is opened. */
export const sourceValidator = v.object({ url: v.string(), size: v.optional(v.number()) });
/** What a write sends: sizes are only ever filled in by the server. */
export const sourceInput = v.object({ url: v.string() });

export const MAX_SOURCES = 10;

/** A skin's sources; skins saved before the list existed have one `download_url`. */
export function sourcesOf(skin: {
	sources?: Source[];
	download_url?: string;
	download_size?: number;
}): Source[] {
	if (skin.sources) return skin.sources;
	if (skin.download_url === undefined) return [];
	return [
		{
			url: skin.download_url,
			...(skin.download_size !== undefined && { size: skin.download_size })
		}
	];
}

/**
 * The saved list: Drive links made direct, each link keeps the size it already had, and a link
 * that's already in the list (in any form) is dropped, so each file shows once in the menu.
 */
export function mergeSources(next: { url: string }[], current: Source[]): Source[] {
	const sizes = new Map(current.flatMap((s) => (s.size === undefined ? [] : [[s.url, s.size]])));
	const seen = new Set<string>();
	return next.flatMap(({ url }) => {
		const direct = directDriveLink(url);
		if (seen.has(direct)) return [];
		seen.add(direct);
		const size = sizes.get(direct);
		return [size === undefined ? { url: direct } : { url: direct, size }];
	});
}

/** A skin's extras link, made direct like the sources, keeping the size it already had. */
export function mergeExtras(
	next: { url: string } | undefined,
	current: Source | undefined
): Source | undefined {
	return next ? mergeSources([next], current ? [current] : [])[0] : undefined;
}

/** Every link a skin downloads from, extras included. */
export const linksOf = (skin: Parameters<typeof sourcesOf>[0] & { extras?: Source }) => [
	...sourcesOf(skin).map((s) => s.url),
	...(skin.extras ? [skin.extras.url] : [])
];

const NAMES: [host: string, name: string][] = [
	["drive.google.com", "Google Drive"],
	["drive.usercontent.google.com", "Google Drive"],
	["mediafire.com", "MediaFire"],
	["cdn.discordapp.com", "Discord"]
];

/** What the download menu calls a source, from its host. */
export function sourceName(url: string): string {
	if (!URL.canParse(url)) return url;
	const host = new URL(url).hostname;
	const known = NAMES.find(([h]) => host === h || host.endsWith("." + h));
	return known ? known[1] : host.replace(/^www\./, "");
}
