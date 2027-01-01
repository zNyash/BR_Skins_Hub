import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { descriptionOf } from "./descriptions";
import type { DeviceColor } from "./devices";
import { isLive, isPublic } from "./live";
import { sortPlayerSkins } from "./order";
import { otherPlayers } from "./playerSkins";
import { LINKABLE_CARDS, type LinkableCard } from "./setupLinks";
import { themeRow } from "./themes";

type ReadPlayer = (id: Id<"players">) => Promise<Doc<"players"> | null>;

type LinkedDevice = {
	_id: Id<"devices">;
	name: string;
	image_url?: string;
	full_w?: number;
	full_h?: number;
	colors?: DeviceColor[];
	added_at: number;
	updated_at?: number;
};

async function themeOf(ctx: QueryCtx, player: Doc<"players">) {
	const row = await themeRow(ctx, player._id);
	if (!row) return null;
	const source = row.copied_from ? await ctx.db.get(row.copied_from) : null;
	return {
		json: row.theme,
		copyable: row.copyable,
		copied_from_name: isPublic(source) ? source.name : null,
		copied_from_osu_id: isPublic(source) ? source.osu_id : null
	};
}

/** One of the player's skins, with their flags on it and who else uses it. */
async function skinEntryOf(
	ctx: QueryCtx,
	player: Doc<"players">,
	r: Doc<"playerSkins">,
	readPlayer: ReadPlayer
) {
	const users = await ctx.db
		.query("playerSkins")
		.withIndex("by_skin", (q) => q.eq("skin_id", r.skin_id))
		.collect();
	const people = await Promise.all(
		users.filter((u) => u.player_id !== player._id).map((u) => readPlayer(u.player_id))
	);
	const byId = new Map(people.flatMap((p) => (isPublic(p) ? [[p._id as string, p]] : [])));
	return {
		skin: await ctx.db.get(r.skin_id),
		position: r.position,
		hidden: r.hidden ?? false,
		main: r.main ?? false,
		mods: r.mods ?? [],
		others: otherPlayers(users, byId, player._id).map((p) => ({
			osu_id: p.osu_id,
			name: p.name
		}))
	};
}

/** The catalog device behind each linked setup card. */
async function linkedDevicesOf(ctx: QueryCtx, player: Doc<"players">) {
	const devices: Partial<Record<LinkableCard, LinkedDevice>> = {};
	for (const card of LINKABLE_CARDS) {
		const id = player.setup?.[card]?.device_id;
		const device = id ? await ctx.db.get(id) : null;
		// A deleted device shows as unlinked: the typed model is still in the setup.
		if (isLive(device)) {
			const { _id, name, image_url, full_w, full_h, colors } = device;
			devices[card] = {
				_id,
				name,
				image_url,
				full_w,
				full_h,
				colors,
				added_at: device._creationTime,
				updated_at: device.updated_at
			};
		}
	}
	return devices;
}

/** A player's page as the profile shows it: their skins in order, with who else uses each. */
export async function playerPage(ctx: QueryCtx, player: Doc<"players">) {
	const relations = await ctx.db
		.query("playerSkins")
		.withIndex("by_player", (q) => q.eq("player_id", player._id))
		.collect();
	// Skins share users, so each player is read once. The promise is kept: the skins load at once.
	const reads = new Map<Id<"players">, Promise<Doc<"players"> | null>>();
	const readPlayer: ReadPlayer = (id) => {
		const read = reads.get(id) ?? ctx.db.get(id);
		reads.set(id, read);
		return read;
	};
	const entries = await Promise.all(relations.map((r) => skinEntryOf(ctx, player, r, readPlayer)));
	const existing = entries.filter((e): e is typeof e & { skin: Doc<"skins"> } => isLive(e.skin));

	// Already in display order; `order` lets the page's "Custom" sort (and its reverse) use it.
	const skins = sortPlayerSkins(existing).map((e, order) => ({
		...e.skin,
		hidden: e.hidden,
		main: e.main,
		mods: e.mods,
		others: e.others,
		order
	}));

	const devices = await linkedDevicesOf(ctx, player);
	return {
		...player,
		description: await descriptionOf(ctx, player),
		skins,
		devices,
		theme: await themeOf(ctx, player)
	};
}
