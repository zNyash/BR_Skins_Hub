import type { FunctionReturnType } from "convex/server";
import type { api } from "$convex/_generated/api";
import type { Action, Area } from "$convex/lib/activity";
import { intlLocale, type Locale } from "$lib/i18n/core";
import type { TKey } from "$lib/i18n/dict";
import type { Translate } from "$lib/i18n/english";

export type ActivityLine = FunctionReturnType<typeof api.activity.list>["page"][number];

/** Part of a sentence. The item it's about stands out, and links to its editor while it exists. */
export type Segment = { text: string; item?: true; path?: string };

type Sentences = { [A in Area]: Record<Action<A>, TKey> };

const SENTENCES: Sentences = {
	requests: {
		approved: "dashboard.activity.requests.approved",
		declined: "dashboard.activity.requests.declined"
	},
	reports: {
		resolved: "dashboard.activity.reports.resolved",
		dismissed: "dashboard.activity.reports.dismissed"
	},
	setups: {
		linked: "dashboard.activity.setups.linked",
		ignored: "dashboard.activity.setups.ignored",
		unignored: "dashboard.activity.setups.unignored"
	},
	skins: {
		added: "dashboard.activity.skins.added",
		edited: "dashboard.activity.skins.edited",
		deleted: "dashboard.activity.skins.deleted",
		restored: "dashboard.activity.skins.restored",
		purged: "dashboard.activity.skins.purged"
	},
	devices: {
		added: "dashboard.activity.devices.added",
		edited: "dashboard.activity.devices.edited",
		deleted: "dashboard.activity.devices.deleted",
		restored: "dashboard.activity.devices.restored",
		purged: "dashboard.activity.devices.purged"
	},
	players: {
		added: "dashboard.activity.players.added",
		edited: "dashboard.activity.players.edited",
		deleted: "dashboard.activity.players.deleted",
		restored: "dashboard.activity.players.restored",
		purged: "dashboard.activity.players.purged",
		theme_edited: "dashboard.activity.players.theme_edited",
		theme_removed: "dashboard.activity.players.theme_removed",
		sessions_ended: "dashboard.activity.players.sessions_ended"
	},
	team: {
		role_given: "dashboard.activity.team.role_given",
		role_changed: "dashboard.activity.team.role_changed",
		role_removed: "dashboard.activity.team.role_removed"
	}
};

/** Ignoring a whole model has no count of setups, so it's worded apart. */
const WHOLE_MODEL: Record<string, TKey> = {
	ignored: "dashboard.activity.setups.ignored_model",
	unignored: "dashboard.activity.setups.unignored_model"
};

const FIELDS: Record<string, TKey> = {
	name: "dashboard.activity.field.name",
	author: "dashboard.activity.field.author",
	sources: "dashboard.activity.field.sources",
	extras: "dashboard.activity.field.extras",
	preview_images: "dashboard.activity.field.images",
	tags: "dashboard.activity.field.tags",
	players: "dashboard.activity.field.players",
	type: "dashboard.activity.field.type",
	full_w: "dashboard.activity.field.size",
	full_h: "dashboard.activity.field.size",
	colors: "dashboard.activity.field.colors",
	image_url: "dashboard.activity.field.photo",
	cover_url: "dashboard.activity.field.cover",
	hue: "dashboard.activity.field.hue",
	description: "dashboard.activity.field.description",
	bio: "dashboard.activity.field.bio",
	previous_usernames: "dashboard.activity.field.previous_usernames",
	links: "dashboard.activity.field.links",
	badges: "dashboard.activity.field.badges",
	skins: "dashboard.activity.field.skins",
	setup: "dashboard.activity.field.setup"
};

const GONE = {
	player: "dashboard.activity.gone.player",
	skin: "dashboard.activity.gone.skin",
	device: "dashboard.activity.gone.device"
} as const satisfies Record<string, TKey>;

const PATHS = {
	player: "/dashboard/players/",
	skin: "/dashboard/skins/",
	device: "/dashboard/devices/"
} as const;

function sentenceKey(line: ActivityLine): TKey {
	if (line.area === "setups" && line.count === undefined && WHOLE_MODEL[line.action])
		return WHOLE_MODEL[line.action];
	// The name goes with the page, and "deleted a deleted player's page" reads wrong.
	if (line.area === "players" && line.action === "purged" && line.target_name === undefined)
		return "dashboard.activity.players.purged_unnamed";
	return (SENTENCES[line.area] as Record<string, TKey>)[line.action];
}

/** "name and images", with fields that read the same (a tablet's width and height) named once. */
function fieldList(fields: string[], t: Translate, locale: Locale): string {
	const names = fields.flatMap((field) => (FIELDS[field] ? [t(FIELDS[field])] : []));
	return new Intl.ListFormat(intlLocale(locale)).format(new Set(names));
}

function itemSegment(line: ActivityLine, t: Translate): Segment {
	const { target_type, target_id, target_name, target_live } = line;
	if (target_name === undefined) return { text: t(GONE[target_type ?? "player"]) };
	return {
		text: target_name,
		item: true,
		...(target_live && target_type && { path: PATHS[target_type] + target_id })
	};
}

// Stand-ins for the names, so a sentence can be cut around them wherever the language puts them.
const ITEM = "\uE000";
const PLAYER = "\uE001";

/** What someone did, as the text after their name. */
export function activitySegments(line: ActivityLine, t: Translate, locale: Locale): Segment[] {
	const sentence = t(sentenceKey(line), {
		item: ITEM,
		player: PLAYER,
		fields: fieldList(line.fields ?? [], t, locale),
		...(line.count !== undefined && { count: line.count }),
		...(line.role && { role: t(`dashboard.role.${line.role}`) })
	});
	// Split on the stand-ins and keep them.
	return sentence
		.split(/([\uE000\uE001])/)
		.filter(Boolean)
		.map((part) => {
			if (part === ITEM) return itemSegment(line, t);
			if (part === PLAYER) return { text: line.player_name ?? t(GONE.player) };
			return { text: part };
		});
}
