import { clampIntensity } from "./lib/intensity";
import { v } from "convex/values";
import { query, type MutationCtx, type QueryCtx } from "./_generated/server";
import { fail, serverMutation, serverQuery, staffMutation } from "./lib/functions";
import { changedFields, logActivity, logPlayerEdit, playerTarget } from "./lib/activity";
import { can, roleOf } from "./lib/roles";
import { isLive, isPublic, live } from "./lib/live";
import { addViews, viewsOf } from "./lib/counters";
import { appendPlayerSkin, liveSkinEntries, reorderSkins, setPlayerSkins } from "./lib/relations";
import { sortPlayerSkins } from "./lib/order";
import { modValidator, otherPlayers, skinPatch } from "./lib/playerSkins";
import { applySetupPatch, hasSetupData, sameValue } from "./lib/setup";
import { LINKABLE_CARDS, linkPatch, type LinkableCard } from "./lib/setupLinks";
import { mergeUsernames } from "./lib/usernames";
import { ownPlayer } from "./lib/ownPlayer";
import { endSessionsOf } from "./lib/sessions";
import { descriptionOf, setDescription } from "./lib/descriptions";
import type { DeviceColor } from "./lib/devices";
import { playerFields, playerLink, profileTab, setupPatchFields } from "./validators";
import type { Doc, Id } from "./_generated/dataModel";

const ONE_DAY_MS = 24 * 60 * 60 * 1000;

export function findByOsuId(ctx: QueryCtx, osuId: number) {
	return ctx.db
		.query("players")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osuId))
		.unique();
}

async function ownPlayerId(ctx: QueryCtx, actorOsuId: number) {
	return (await ownPlayer(ctx, actorOsuId))?._id ?? null;
}

/** Staff with content.edit may edit any player; everyone else only their own. */
async function assertMayEditPlayer(
	ctx: QueryCtx,
	actorOsuId: number,
	playerId: Id<"players">,
	errorKey: string
) {
	if (can(await roleOf(ctx, actorOsuId), "content.edit")) return;
	if ((await ownPlayerId(ctx, actorOsuId)) !== playerId) fail(403, errorKey);
}

function normalizePlayerId(ctx: QueryCtx, id: string): Id<"players"> {
	return ctx.db.normalizeId("players", id) ?? fail(404, "errors.player.not_found");
}

/** The player a write is about; a deleted one is gone for writes too. */
async function livePlayer(ctx: QueryCtx, id: string) {
	const player = await ctx.db.get(normalizePlayerId(ctx, id));
	return isLive(player) ? player : fail(404, "errors.player.not_found");
}

export const list = query({
	args: {},
	handler: async (ctx) => (await ctx.db.query("players").collect()).filter(isPublic)
});

/** The dashboard's player list: hidden pages included (marked by disabled_at). */
export const listForStaff = serverQuery({
	args: {},
	handler: async (ctx) => {
		const [players, descriptions] = await Promise.all([
			ctx.db.query("players").collect(),
			ctx.db.query("playerDescriptions").collect()
		]);
		// The dashboard's player editor edits the description too.
		const texts = new Map(descriptions.map((d) => [d.player_id, d.text]));
		return live(players).map((p) => ({ ...p, description: texts.get(p._id) ?? p.description }));
	}
});

/** The players list: every live player with how many skins their page shows (hidden ones left
 * out). One read of each table, where players.list + skins.listWithPlayers read players twice. */
export const listWithSkinCounts = query({
	args: {},
	handler: async (ctx) => {
		const [players, relations, skins, devices] = await Promise.all([
			ctx.db.query("players").collect(),
			ctx.db.query("playerSkins").collect(),
			ctx.db.query("skins").collect(),
			ctx.db.query("devices").collect()
		]);
		const liveSkins = new Set(live(skins).map((s) => s._id));
		const deviceNames = new Map(live(devices).map((d) => [d._id, d.name]));
		const counts = new Map<Id<"players">, number>();
		for (const r of relations) {
			if (r.hidden || !liveSkins.has(r.skin_id)) continue;
			counts.set(r.player_id, (counts.get(r.player_id) ?? 0) + 1);
		}
		// A page with nothing on it stays off the list until it gets a skin or a setup.
		return players
			.filter(isPublic)
			.map((p) => ({
				...p,
				setup: catalogNames(p.setup, deviceNames),
				skin_count: counts.get(p._id) ?? 0
			}))
			.filter((p) => p.skin_count > 0 || hasSetupData(p.setup));
	}
});

/** The setup with each linked card's model replaced by its catalog name, as the profile shows it.
 * A deleted device isn't in `names`, so its card keeps the typed model. */
function catalogNames(setup: Doc<"players">["setup"], names: Map<Id<"devices">, string>) {
	if (!setup) return setup;
	const shown = { ...setup };
	for (const card of LINKABLE_CARDS) {
		const id = shown[card]?.device_id;
		const name = id && names.get(id);
		if (name) Object.assign(shown, { [card]: { ...shown[card], model: name } });
	}
	return shown;
}

/** Every player's view count (new counter rows only; add the legacy `views` field on top).
 * Its own query so a view only re-runs this small one, not the lists. */
export const viewCounts = query({
	args: {},
	handler: async (ctx) =>
		(await ctx.db.query("playerViews").collect()).map((r) => ({ id: r.player_id, count: r.count }))
});

/** One player's view count, like viewCounts. */
export const viewsFor = query({
	args: { id: v.id("players") },
	handler: (ctx, { id }) => viewsOf(ctx, id)
});

async function themeOf(ctx: QueryCtx, player: Doc<"players">) {
	const row = await ctx.db
		.query("playerThemes")
		.withIndex("by_player", (q) => q.eq("player_id", player._id))
		.unique();
	if (!row) return null;
	const source = row.copied_from ? await ctx.db.get(row.copied_from) : null;
	return {
		json: row.theme,
		copyable: row.copyable,
		copied_from_name: isPublic(source) ? source.name : null,
		copied_from_osu_id: isPublic(source) ? source.osu_id : null
	};
}

/** A player's page as the profile shows it: their skins in order, with who else uses each. */
async function playerPage(ctx: QueryCtx, player: Doc<"players">) {
	const relations = await ctx.db
		.query("playerSkins")
		.withIndex("by_player", (q) => q.eq("player_id", player._id))
		.collect();
	// Skins share users, so each player is read once. The promise is kept: the skins load at once.
	const reads = new Map<Id<"players">, Promise<Doc<"players"> | null>>();
	const readPlayer = (id: Id<"players">) => {
		const read = reads.get(id) ?? ctx.db.get(id);
		reads.set(id, read);
		return read;
	};
	const entries = await Promise.all(
		relations.map(async (r) => {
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
		})
	);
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

	const devices: Partial<
		Record<
			LinkableCard,
			{
				_id: Id<"devices">;
				name: string;
				image_url?: string;
				full_w?: number;
				full_h?: number;
				colors?: DeviceColor[];
				added_at: number;
				updated_at?: number;
			}
		>
	> = {};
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
	return {
		...player,
		description: await descriptionOf(ctx, player),
		skins,
		devices,
		theme: await themeOf(ctx, player)
	};
}

export const get = query({
	args: { osu_id: v.number() },
	handler: async (ctx, { osu_id }) => {
		const player = await findByOsuId(ctx, osu_id);
		return isPublic(player) ? await playerPage(ctx, player) : null;
	}
});

/** The signed-in player's own page, shown to them even while they've hidden it. */
export const getOwn = serverQuery({
	args: { actor_osu_id: v.number() },
	handler: async (ctx, { actor_osu_id }) => {
		const player = await ownPlayer(ctx, actor_osu_id);
		return player ? await playerPage(ctx, player) : null;
	}
});

/** What Settings edits away from the profile. Unlike getOwn, it reads no skins. */
export const ownSettings = serverQuery({
	args: { actor_osu_id: v.number() },
	handler: async (ctx, { actor_osu_id }) => {
		const player = await ownPlayer(ctx, actor_osu_id);
		if (!player) return null;
		const { name, links = [], disabled_at } = player;
		return { name, links, disabled_at };
	}
});

/** The player hides their page (visitors get "not found") or shows it again. */
export const setOwnDisabled = serverMutation({
	args: { actor_osu_id: v.number(), disabled: v.boolean() },
	handler: async (ctx, { actor_osu_id, disabled }) => {
		const player = (await ownPlayer(ctx, actor_osu_id)) ?? fail(403, "errors.player.no_own_page");
		await ctx.db.patch(player._id, { disabled_at: disabled ? Date.now() : undefined });
	}
});

/**
 * The player deletes their own page, typing their osu! username to confirm. A soft delete like
 * any other: only the Owner can restore it, and it's purged for good after SELF_DELETE_PURGE_DAYS.
 */
export const deleteOwn = serverMutation({
	args: { actor_osu_id: v.number(), username: v.string() },
	handler: async (ctx, { actor_osu_id, username }) => {
		const player = (await ownPlayer(ctx, actor_osu_id)) ?? fail(403, "errors.player.no_own_page");
		const user = await ctx.db
			.query("authUsers")
			.withIndex("by_osu_id", (q) => q.eq("osu_id", actor_osu_id))
			.unique();
		const typed = username.trim().toLowerCase();
		if (!user || typed !== user.username.toLowerCase()) {
			fail(400, "errors.player.username_mismatch");
		}
		await ctx.db.patch(player._id, {
			deleted_at: Date.now(),
			deleted_by: actor_osu_id,
			deleted_self: true
		});
		await endSessionsOf(ctx, actor_osu_id);
	}
});

// Previous usernames are curated by admins, so new ones are added but none are dropped.
type OsuFields = {
	name: string;
	cover_url?: string;
	avatar_url?: string;
	previous_usernames: string[];
};

/** Brings a live player up to date with their osu! profile. */
export async function syncExisting(ctx: MutationCtx, existing: Doc<"players">, fields: OsuFields) {
	const { name, cover_url, avatar_url, previous_usernames } = fields;
	const now = Date.now();
	const usernames = mergeUsernames(existing.previous_usernames ?? [], previous_usernames);
	const changed =
		existing.name !== name ||
		existing.cover_url !== cover_url ||
		existing.avatar_url !== avatar_url ||
		!sameValue(usernames, existing.previous_usernames ?? []);
	// Every write here makes the cached whole-table queries read all players again, so a
	// login that changes nothing only refreshes synced_at, and at most once a day.
	if (changed) {
		await ctx.db.patch(existing._id, {
			name,
			cover_url,
			avatar_url,
			previous_usernames: usernames,
			updated_at: now,
			synced_at: now
		});
	} else if (existing.synced_at === undefined || now - existing.synced_at > ONE_DAY_MS) {
		await ctx.db.patch(existing._id, { synced_at: now });
	} else {
		return existing;
	}
	return await ctx.db.get(existing._id);
}

export async function insertFromOsu(ctx: MutationCtx, fields: OsuFields & { osu_id: number }) {
	const now = Date.now();
	return await ctx.db.insert("players", { ...fields, updated_at: now, synced_at: now });
}

// With only_if_exists (logins, refreshes) a missing player is not created and null is returned.
// A player it does create carries `created: true`.
export const syncFromOsu = serverMutation({
	args: {
		osu_id: v.number(),
		name: v.string(),
		cover_url: v.optional(v.string()),
		avatar_url: v.optional(v.string()),
		previous_usernames: v.array(v.string()),
		only_if_exists: v.boolean(),
		/** The staff member adding the player by hand, for the activity log. */
		added_by: v.optional(v.number())
	},
	handler: async (ctx, { osu_id, only_if_exists, added_by, ...fields }) => {
		const existing = await findByOsuId(ctx, osu_id);
		// A deleted player stays deleted: logging in again neither restores nor re-creates it.
		if (existing?.deleted_at !== undefined) return null;

		if (existing) return await syncExisting(ctx, existing, fields);
		if (only_if_exists) return null;
		const player = (await ctx.db.get(await insertFromOsu(ctx, { osu_id, ...fields })))!;
		if (added_by !== undefined) {
			await logActivity(ctx, added_by, {
				area: "players",
				action: "added",
				...playerTarget(player)
			});
		}
		return { ...player, created: true };
	}
});

export const update = staffMutation("content.edit")({
	args: {
		id: v.string(),
		...playerFields,
		/** Left out when the editor didn't touch the list: the stored links stay as they are. */
		skins: v.optional(v.array(v.object({ id: v.id("skins"), hidden: v.boolean() })))
	},
	handler: async (ctx, { id, skins, hue, description, ...fields }) => {
		const current = await livePlayer(ctx, id);
		const playerId = current._id;
		const skinDocs = await Promise.all((skins ?? []).map((s) => ctx.db.get(s.id)));
		if (!skinDocs.every(isLive)) fail(404, "errors.skin.not_found");
		// Giving or taking badges is the Owner's call, even for Admins who may edit the rest.
		if (fields.badges !== undefined && !sameValue(fields.badges, current.badges ?? [])) {
			if (!can(ctx.role, "badges.give")) fail(403, "errors.access.denied");
		}

		const before = {
			...current,
			description: await descriptionOf(ctx, current),
			skins: await liveSkinEntries(ctx.db, playerId)
		};
		const changed = changedFields(before, { ...fields, hue, description, skins });
		// A save that changes nothing leaves the "updated" date alone.
		if (changed.length === 0) return;

		await ctx.db.patch(playerId, {
			...fields,
			...(hue !== undefined && { hue: hue ?? undefined }),
			updated_at: Date.now()
		});
		if (description !== undefined) await setDescription(ctx, current, description);
		if (skins) await setPlayerSkins(ctx.db, playerId, skins);
		await logPlayerEdit(ctx, ctx.actorOsuId, current, "edited", changed);
	}
});

export const updateOwnProfile = serverMutation({
	args: {
		actor_osu_id: v.number(),
		description: v.optional(v.string()),
		bio: v.optional(v.string()),
		links: v.optional(v.array(playerLink)),
		/** The links the editor loaded; the save fails if the stored ones changed since. */
		links_base: v.optional(v.array(playerLink)),
		tab_order: v.optional(v.array(profileTab)),
		/** null clears it (JSON drops undefined, so null is how "remove" reaches Convex). */
		hue: v.optional(v.union(v.number(), v.null())),
		chroma_scale: v.optional(v.number())
	},
	handler: async (
		ctx,
		{ actor_osu_id, description, bio, links, links_base, tab_order, hue, chroma_scale }
	) => {
		if (chroma_scale !== undefined && !Number.isFinite(chroma_scale)) {
			fail(400, "errors.theme.bad_chroma");
		}
		const playerId =
			(await ownPlayerId(ctx, actor_osu_id)) ?? fail(403, "errors.access.own_profile");

		const changes = {
			...(bio !== undefined && { bio }),
			...(tab_order !== undefined && { tab_order }),
			...(hue !== undefined && { hue: hue ?? undefined }),
			...(chroma_scale !== undefined && { chroma_scale: clampIntensity(chroma_scale) }),
			...(links !== undefined && { links: links.filter((link) => link.value.trim() !== "") })
		};
		const player = (await ctx.db.get(playerId)) ?? fail(403, "errors.access.own_profile");
		if (links_base !== undefined && !sameValue(player.links ?? [], links_base))
			fail(409, "errors.player.links_changed");
		// A save that changes nothing leaves the "updated" date alone.
		const unchanged = Object.entries(changes).every(([key, value]) =>
			sameValue(value, player[key as keyof typeof changes])
		);
		const newDescription =
			description !== undefined && description !== ((await descriptionOf(ctx, player)) ?? "");
		if (unchanged && !newDescription) return;
		const now = Date.now();
		await ctx.db.patch(playerId, { ...changes, updated_at: now, edited_at: now });
		if (newDescription) await setDescription(ctx, player, description);
	}
});

export const reorderOwnSkins = serverMutation({
	args: { actor_osu_id: v.number(), skin_ids: v.array(v.id("skins")) },
	handler: async (ctx, { actor_osu_id, skin_ids }) => {
		const playerId =
			(await ownPlayerId(ctx, actor_osu_id)) ?? fail(403, "errors.access.own_skins_order");

		const before = await ctx.db
			.query("playerSkins")
			.withIndex("by_player", (q) => q.eq("player_id", playerId))
			.collect();
		await reorderSkins(ctx.db, playerId, skin_ids);
		const moved = skin_ids.some(
			(id, position) => before.find((r) => r.skin_id === id)?.position !== position
		);
		if (moved) await ctx.db.patch(playerId, { edited_at: Date.now() });
	}
});

/** The player adds an existing skin to their own profile, at the end of their list. */
export const addOwnSkin = serverMutation({
	args: { actor_osu_id: v.number(), skin_id: v.id("skins") },
	handler: async (ctx, { actor_osu_id, skin_id }) => {
		const playerId = (await ownPlayerId(ctx, actor_osu_id)) ?? fail(403, "errors.access.own_skins");
		if (!isLive(await ctx.db.get(skin_id))) fail(404, "errors.skin.not_found");

		const linked = await ctx.db
			.query("playerSkins")
			.withIndex("by_player_skin", (q) => q.eq("player_id", playerId).eq("skin_id", skin_id))
			.unique();
		if (linked) return;

		await appendPlayerSkin(ctx.db, playerId, skin_id);
		await ctx.db.patch(playerId, { edited_at: Date.now() });
	}
});

/** Drops only the relation; the skin itself stays. */
export const removeOwnSkin = serverMutation({
	args: { actor_osu_id: v.number(), skin_id: v.id("skins") },
	handler: async (ctx, { actor_osu_id, skin_id }) => {
		const playerId = (await ownPlayerId(ctx, actor_osu_id)) ?? fail(403, "errors.access.own_skins");
		const relation = await ctx.db
			.query("playerSkins")
			.withIndex("by_player_skin", (q) => q.eq("player_id", playerId).eq("skin_id", skin_id))
			.unique();
		if (!relation) fail(404, "errors.skin.not_used");
		await ctx.db.delete(relation._id);
		await ctx.db.patch(playerId, { edited_at: Date.now() });
	}
});

// Merged inside the transaction, so two people editing different cards don't clash.
export const updateSetup = serverMutation({
	args: { actor_osu_id: v.number(), id: v.string(), ...setupPatchFields },
	handler: async (ctx, { actor_osu_id, id, ...patch }) => {
		const player = await livePlayer(ctx, id);
		const playerId = player._id;

		await assertMayEditPlayer(ctx, actor_osu_id, playerId, "errors.access.own_setup");

		const devices = live(await ctx.db.query("devices").collect());
		const linked = linkPatch(patch, player.setup, devices);
		if ("status" in linked) fail(linked.status, linked.key);

		// A save that changes nothing leaves the "updated" date alone.
		const setup = applySetupPatch(player.setup, linked.patch);
		if (sameValue(setup, player.setup)) return;
		const now = Date.now();
		const self = player.osu_id === actor_osu_id;
		await ctx.db.patch(playerId, { setup, updated_at: now, ...(self && { edited_at: now }) });
		await logPlayerEdit(ctx, actor_osu_id, player, "edited", ["setup"]);
	}
});

/** A player's main/hidden/mods flags on one of their skins, by the player themself or an admin. */
export const updateSkin = serverMutation({
	args: {
		actor_osu_id: v.number(),
		id: v.string(),
		skin_id: v.string(),
		main: v.optional(v.boolean()),
		hidden: v.optional(v.boolean()),
		mods: v.optional(v.array(modValidator))
	},
	handler: async (ctx, { actor_osu_id, id, skin_id, ...flags }) => {
		const player = await livePlayer(ctx, id);
		const playerId = player._id;
		const skinId = ctx.db.normalizeId("skins", skin_id);
		if (!skinId || !isLive(await ctx.db.get(skinId))) fail(404, "errors.skin.not_found");

		await assertMayEditPlayer(ctx, actor_osu_id, playerId, "errors.access.own_skins");

		const relation = await ctx.db
			.query("playerSkins")
			.withIndex("by_player_skin", (q) => q.eq("player_id", playerId).eq("skin_id", skinId))
			.unique();
		if (!relation) fail(404, "errors.skin.not_used");

		const patch = skinPatch(flags);
		const before = { ...relation, main: relation.main ?? false, hidden: relation.hidden ?? false };
		if (changedFields(before, patch).length === 0) return;
		await ctx.db.patch(relation._id, patch);
		if (player.osu_id === actor_osu_id) await ctx.db.patch(playerId, { edited_at: Date.now() });
		await logPlayerEdit(ctx, actor_osu_id, player, "edited", ["skins"]);
	}
});

export const incrementViews = serverMutation({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const player = await livePlayer(ctx, id);
		await addViews(ctx, player._id);
	}
});

export const remove = staffMutation("content.delete")({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const player = await livePlayer(ctx, id);
		// Soft: skin links, setup and the login link stay, so the Owner can restore it.
		// deleted_self cleared: a staff delete waits for the Owner, never for the 60-day purge.
		await ctx.db.patch(player._id, {
			deleted_at: Date.now(),
			deleted_by: ctx.actorOsuId,
			deleted_self: undefined
		});
		await logActivity(ctx, ctx.actorOsuId, {
			area: "players",
			action: "deleted",
			...playerTarget(player)
		});
	}
});
