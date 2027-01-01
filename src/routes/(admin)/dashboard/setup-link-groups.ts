import Fuse from "fuse.js";
import { confidentMatch, normalizeModel } from "$convex/lib/deviceMatch";
import { LINKABLE_CARDS, type LinkableCard } from "$convex/lib/setupLinks";
import type { Id } from "$convex/_generated/dataModel";
import type { DashboardPlayer, Device } from "$lib/types";

export type LinkGroup = {
	type: LinkableCard;
	key: string;
	label: string;
	variants: string[];
	cards: { player_id: Id<"players">; card: LinkableCard }[];
	/** Every card has `link: "manual"`: the player removed the link. */
	allKept: boolean;
	closest: Device | null;
	/** Hidden by an admin: "cards" = these cards until re-saved, "forever" = the typed model itself. */
	ignored: "cards" | "forever" | null;
};

export type IgnoredModel = { type: string; key: string };

function ignoredAs(forever: boolean, theseCards: true | undefined): LinkGroup["ignored"] {
	if (forever) return "forever";
	if (theseCards) return "cards";
	return null;
}

/** The catalog device of this type whose name is closest to what was typed. */
function closestDevice(ofType: Device[], typed: string): Device | null {
	if (ofType.length === 0) return null;
	const search = new Fuse(ofType, { keys: ["name"], threshold: 0.4 });
	return search.search(typed)[0]?.item ?? null;
}

/**
 * Unlinked setup cards (or linked to a deleted device) with a typed model, grouped by (type, normalized model). A card flagged
 * "manual" is listed even when its text confidently matches; an unflagged confident match is not
 * (it is linked, or the re-check will link it).
 *
 * Ignored cards are grouped apart: a model ignored forever takes all its cards; otherwise cards
 * flagged `ignored` form their own group, so a card its player re-saved shows up again on its own.
 */
export function linkGroups(
	players: DashboardPlayer[],
	devices: Device[],
	ignoredModels: IgnoredModel[] = []
): LinkGroup[] {
	const forever = new Set(ignoredModels.map((m) => `${m.type}:${m.key}`));
	// `devices` are the live ones: a card still linked to a deleted device needs a new link.
	const liveIds = new Set<string>(devices.map((d) => d._id));
	type Draft = {
		type: LinkableCard;
		key: string;
		typed: Map<string, number>;
		cards: LinkGroup["cards"];
		kept: number;
		ignored: LinkGroup["ignored"];
	};
	const drafts = new Map<string, Draft>();

	for (const player of players) {
		for (const card of LINKABLE_CARDS) {
			const value = player.setup?.[card] as {
				model?: string;
				device_id?: string;
				link?: "manual";
				ignored?: true;
			};
			if (!value || (value.device_id && liveIds.has(value.device_id))) continue;
			const model = value.model?.trim() ?? "";
			const key = normalizeModel(model);
			if (key === "") continue;
			if (value.link !== "manual" && confidentMatch(model, card, devices)) continue;

			const ignored = ignoredAs(forever.has(`${card}:${key}`), value.ignored);
			const id = `${card}:${key}:${ignored}`;
			let draft = drafts.get(id);
			if (!draft) {
				draft = { type: card, key, typed: new Map(), cards: [], kept: 0, ignored };
				drafts.set(id, draft);
			}
			draft.typed.set(model, (draft.typed.get(model) ?? 0) + 1);
			draft.cards.push({ player_id: player._id, card });
			if (value.link === "manual") draft.kept++;
		}
	}

	return [...drafts.values()]
		.map((d): LinkGroup => {
			const variants = [...d.typed.entries()].sort((a, b) => b[1] - a[1]).map(([text]) => text);
			const closest = closestDevice(
				devices.filter((x) => x.type === d.type),
				variants[0]
			);
			return {
				type: d.type,
				key: d.key,
				label: variants[0].toUpperCase(),
				variants,
				cards: d.cards,
				allKept: d.kept === d.cards.length,
				closest,
				ignored: d.ignored
			};
		})
		.sort((a, b) => b.cards.length - a.cards.length || a.label.localeCompare(b.label));
}

/** The players behind a group's cards, each once and in card order: the first `max`, and how
 * many more. A card whose player is gone is skipped. */
export function groupPlayers<P extends { _id: string }>(
	cards: { player_id: string }[],
	players: P[],
	max = 3
): { shown: P[]; more: number } {
	const byId = new Map(players.map((p) => [p._id, p]));
	const found = [...new Set(cards.map((c) => c.player_id))].flatMap((id) => byId.get(id) ?? []);
	return { shown: found.slice(0, max), more: Math.max(0, found.length - max) };
}
