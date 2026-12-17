import type { Doc } from "$convex/_generated/dataModel";

export type LinkType = NonNullable<Doc<"players">["links"]>[number]["type"];

type Platform = Exclude<LinkType, "discord" | "custom">;

export const LINK_ICONS: Record<LinkType, string> = {
	twitter: "simple-icons:x",
	twitch: "simple-icons:twitch",
	kick: "simple-icons:kick",
	youtube: "simple-icons:youtube",
	github: "simple-icons:github",
	discord: "simple-icons:discord",
	custom: "link"
};

/** What each link type is called in tooltips and screen-reader labels. */
export const LINK_NAMES: Record<LinkType, string> = {
	twitter: "X",
	twitch: "Twitch",
	kick: "Kick",
	youtube: "YouTube",
	github: "GitHub",
	discord: "Discord",
	custom: "Website"
};

const PLATFORMS: Record<
	Platform,
	{ hosts: string[]; url: (user: string) => string; label: (user: string) => string }
> = {
	twitter: {
		hosts: ["x.com", "twitter.com"],
		url: (u) => `https://x.com/${u}`,
		label: (u) => `@${u}`
	},
	twitch: { hosts: ["twitch.tv"], url: (u) => `https://twitch.tv/${u}`, label: (u) => u },
	kick: { hosts: ["kick.com"], url: (u) => `https://kick.com/${u}`, label: (u) => u },
	youtube: {
		hosts: ["youtube.com"],
		url: (u) => `https://youtube.com/@${u}`,
		label: (u) => `@${u}`
	},
	github: { hosts: ["github.com"], url: (u) => `https://github.com/${u}`, label: (u) => u }
};

const USERNAME = /^@?([\w.-]+)$/;

function parseHttpUrl(value: string): URL | null {
	try {
		const url = new URL(value);
		return url.protocol === "http:" || url.protocol === "https:" ? url : null;
	} catch {
		return null;
	}
}

/** An http(s) URL, so it's safe as an href (no javascript: or data:). */
export const isHttpUrl = (value: string) => parseHttpUrl(value) !== null;

const bareHost = (url: URL) => url.hostname.replace(/^(www|m|mobile)\./, "");

const platformOf = (url: URL) =>
	(Object.keys(PLATFORMS) as Platform[]).find((p) => PLATFORMS[p].hosts.includes(bareHost(url)));

const SCHEME = /^https?:\/\//i;
const HOST_AND_PATH = /^[a-z0-9-]+(\.[a-z0-9-]+)+(\/\S*)?$/i;

// A URL as people paste it, with or without https://. Without it, only text with a path or a
// known platform host counts, so a handle with a dot ("vitor.nyash") stays a handle.
// `site`: the text is meant as a website (a Custom row), so a bare host like "osu.ppy.sh" counts.
function parseLooseUrl(value: string, site = false): URL | null {
	const text = value.trim();
	if (SCHEME.test(text)) return parseHttpUrl(text);
	if (!HOST_AND_PATH.test(text)) return null;
	const url = parseHttpUrl(`https://${text}`);
	return url && (site || text.includes("/") || platformOf(url)) ? url : null;
}

/**
 * What a typed or pasted link is, when it's a URL: a platform profile becomes that platform with
 * just the handle, another page on a platform keeps its full URL, any other site is a custom link.
 * Null for a bare handle (or a platform URL with no handle yet): the chosen platform stays.
 */
export function detectLink(value: string): { type: LinkType; value: string } | null {
	const url = parseLooseUrl(value);
	if (!url) return null;
	const type = platformOf(url);
	if (!type) return { type: "custom", value: url.href };

	const segments = url.pathname.split("/").filter(Boolean);
	if (segments.length === 0) return null;
	const [first] = segments;
	const profile =
		segments.length === 1 && USERNAME.test(first) && (type !== "youtube" || first.startsWith("@"));
	return profile ? { type, value: first.replace(/^@/, "") } : { type, value: url.href };
}

/** A link as it's saved: platform URLs moved to their platform as a handle, handles without @. */
export function normalizeLink(link: { type: LinkType; value: string }): {
	type: LinkType;
	value: string;
} {
	const value = link.value.trim();
	const detected = detectLink(value);
	if (detected) return detected;
	if (link.type === "discord") return { type: "discord", value };
	const bare = link.type === "custom" ? null : USERNAME.exec(value)?.[1];
	return { type: link.type, value: bare ?? value };
}

/**
 * Turns a stored link (a full URL or a bare username, both exist in the data) into what the
 * profile shows. Anything that doesn't parse as expected gets no href, so it's never clickable.
 */
export function linkTarget(type: LinkType, value: string): { href: string | null; label: string } {
	const plain = { href: null, label: value };

	if (type === "discord") return plain; // no profile URL: the button copies the username
	if (type === "custom") {
		const url = parseLooseUrl(value, true);
		return url ? { href: url.href, label: bareHost(url) } : plain;
	}

	const platform = PLATFORMS[type];
	const profile = (user: string) => ({ href: platform.url(user), label: platform.label(user) });

	const bare = USERNAME.exec(value)?.[1];
	if (bare) return profile(bare);

	const url = parseLooseUrl(value);
	if (!url || !platform.hosts.includes(bareHost(url))) return plain;

	// Only a single path segment is a profile (`x.com/foo`, `youtube.com/@foo`). Longer paths
	// (`youtube.com/channel/UC…`, `twitch.tv/videos/123`) point at something else, so they keep
	// their own URL instead of being rewritten into a profile link for the wrong account.
	const segments = url.pathname.split("/").filter(Boolean);
	if (segments.length === 0) return plain;
	if (type === "youtube") {
		if (segments.length === 1 && segments[0].startsWith("@")) return profile(segments[0].slice(1));
		const legacy = ["channel", "c", "user"].includes(segments[0]) && segments[1];
		return { href: url.href, label: legacy ? segments[1] : bareHost(url) };
	}
	return segments.length === 1
		? profile(segments[0].replace(/^@/, ""))
		: { href: url.href, label: bareHost(url) };
}

export const isBlankLink = (link: { value: string }) => link.value.trim() === "";

/** An empty row would be dropped silently on save, so it has to be filled in or removed first. */
export const hasBlankLink = (links: { value: string }[]) => links.some(isBlankLink);
