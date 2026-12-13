// What each page puts in the browser tab and in link embeds (Discord, Twitter...). Pure, so pages
// build it from their data and the url without another load().
// The browser tab follows the visitor's language (the `t` passed in); embeds are always English,
// so the description lines below are plain English, not dictionary lines.

import type { TKey } from "$lib/i18n/dict";
import { english, type Translate } from "$lib/i18n/english";

export const TITLE_SUFFIX = "BR Skins Hub";
export const PLAYERS_DESCRIPTION = "Brazilian osu! players, the skins they use and their setups.";
export const SKINS_DESCRIPTION = "osu! skins used by Brazilian players.";

export type PageMeta = {
	/** The browser tab. */
	title: string;
	/** The embed's title; the embed shows the site name on its own. */
	ogTitle: string;
	description: string;
	url: string;
	/** Always a 1200×630 image. */
	image: string;
	card: "summary" | "summary_large_image";
};

type SetupCard = "tablet" | "mouse" | "keyboard" | "monitor";

export type MetaPlayer = {
	name: string;
	osu_id: number;
	bio?: string;
	description?: string;
	skins: { name: string; hidden: boolean; main: boolean }[];
	setup?: { main_input?: "tablet" | "mouse" } & Partial<Record<SetupCard, { model?: string }>>;
	devices: Partial<Record<SetupCard, { name: string }>>;
};

const TABS = { skins: "Skins", setup: "Setup", about: "About" } as const;
type Tab = keyof typeof TABS;
const SETUP_ORDER: SetupCard[] = ["tablet", "mouse", "keyboard", "monitor"];

export function pageTitle(name: string): string {
	return `${name} · ${TITLE_SUFFIX}`;
}

export function canonicalUrl(url: URL): string {
	const tab = url.searchParams.get("tab");
	return url.origin + url.pathname + (tab ? `?tab=${encodeURIComponent(tab)}` : "");
}

export function clip(text: string, max = 200): string {
	if (text.length <= max) return text;
	const cut = text.slice(0, max);
	const space = cut.lastIndexOf(" ");
	return (space > 0 ? cut.slice(0, space) : cut).trimEnd() + "…";
}

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function visibleSkins<S extends { hidden: boolean }>(player: { skins: S[] }): S[] {
	return player.skins.filter((s) => !s.hidden);
}

/** Players may mark several skins as main; the first one in their order leads. */
export function mainSkin<S extends { hidden: boolean; main: boolean }>(player: {
	skins: S[];
}): S | null {
	return visibleSkins(player).find((s) => s.main) ?? null;
}

function skinLine(player: MetaPlayer): string {
	const count = visibleSkins(player).length;
	if (count === 0) return "No skins yet";
	const main = mainSkin(player);
	return `Uses ${plural(count, "skin")}` + (main ? ` · main: ${main.name}` : "");
}

function setupLine(player: MetaPlayer): string {
	const names = SETUP_ORDER.flatMap((card) => {
		const name = player.devices[card]?.name ?? player.setup?.[card]?.model;
		return name ? [name] : [];
	});
	const input = player.setup?.main_input;
	if (names.length === 0 && !input) return "No setup yet";
	const parts = [
		names.length ? `Plays on ${names.join(", ")}` : "",
		input ? `${input} player` : ""
	];
	return parts.filter(Boolean).join(" · ");
}

// The description is markdown/BBCode; an embed only takes plain text.
function plainText(text: string): string {
	return text
		.replace(/\[\/?[a-z]+(=[^\]]*)?\]/gi, "")
		.replace(/[*_#>`~]/g, "")
		.replace(/\s+/g, " ")
		.trim();
}

function aboutLine(player: MetaPlayer): string {
	if (player.bio?.trim()) return player.bio.trim();
	const description = player.description ? plainText(player.description) : "";
	return description ? clip(description, 160) : skinLine(player);
}

export function playerMeta(player: MetaPlayer, url: URL): PageMeta {
	const param = url.searchParams.get("tab");
	const tab = param && Object.hasOwn(TABS, param) ? (param as Tab) : null;
	const bio = player.bio?.trim();
	const description =
		tab === "skins"
			? skinLine(player)
			: tab === "setup"
				? setupLine(player)
				: tab === "about"
					? aboutLine(player)
					: [bio, skinLine(player)].filter(Boolean).join("\n");
	return {
		title: pageTitle(player.name),
		ogTitle: tab ? `${player.name} · ${TABS[tab]}` : player.name,
		description: clip(description),
		url: url.origin + url.pathname + (tab ? `?tab=${tab}` : ""),
		image: `${url.origin}/og/player/${player.osu_id}.png`,
		card: "summary_large_image"
	};
}

export function skinMeta(
	skin: { _id: string; name: string; author?: string; download_count: number; players: unknown[] },
	url: URL,
	t: Translate
): PageMeta {
	const nameIn = (tr: Translate) =>
		skin.author ? tr("public.skin.title_by", { name: skin.name, author: skin.author }) : skin.name;
	const parts = [
		skin.author ? `osu! skin by ${skin.author}` : "osu! skin",
		skin.players.length ? `used by ${plural(skin.players.length, "player")}` : "",
		skin.download_count ? plural(skin.download_count, "download") : ""
	];
	return {
		title: pageTitle(nameIn(t)),
		ogTitle: nameIn(english),
		description: clip(parts.filter(Boolean).join(" · ")),
		url: canonicalUrl(url),
		image: `${url.origin}/og/skin/${skin._id}.png`,
		card: "summary_large_image"
	};
}

/** `description` goes to the embed, so callers pass English. */
export function staticMeta(
	title: TKey,
	description: string,
	url: URL,
	t: Translate,
	card: PageMeta["card"] = "summary"
): PageMeta {
	return {
		title: pageTitle(t(title)),
		ogTitle: english(title),
		description: clip(description),
		url: canonicalUrl(url),
		image: `${url.origin}/og/site.png`,
		card
	};
}
