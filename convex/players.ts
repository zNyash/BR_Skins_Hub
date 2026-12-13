import { v } from "convex/values";
import { query, type QueryCtx } from "./_generated/server";
import { fail, serverMutation, staffMutation } from "./lib/functions";
import { can, roleOf } from "./lib/roles";
import { isLive, live } from "./lib/live";
import { setPlayerSkins } from "./lib/relations";
import { isSameSet, sortPlayerSkins } from "./lib/order";
import { modValidator, otherPlayers, skinPatch } from "./lib/playerSkins";
import { applySetupPatch, sameValue } from "./lib/setup";
import { LINKABLE_CARDS, linkPatch, type LinkableCard } from "./lib/setupLinks";
import { mergeUsernames } from "./lib/usernames";
import { playerFields, playerLink, profileTab, setupPatchFields } from "./validators";
import type { Doc, Id } from "./_generated/dataModel";

function findByOsuId(ctx: QueryCtx, osuId: number) {
	return ctx.db
		.query("players")
		.withIndex("by_osu_id", (q) => q.eq("osu_id", osuId))
		.unique();
}

function normalizePlayerId(ctx: QueryCtx, id: string): Id<"players"> {
	return ctx.db.normalizeId("players", id) ?? fail(404, "Player not found");
}

export const list = query({
	args: {},
	handler: async (ctx) => live(await ctx.db.query("players").collect())
});

export const get = query({
	args: { osu_id: v.number() },
	handler: async (ctx, { osu_id }) => {
		const player = await findByOsuId(ctx, osu_id);
		if (!isLive(player)) return null;

		const relations = await ctx.db
			.query("playerSkins")
			.withIndex("by_player", (q) => q.eq("player_id", player._id))
			.collect();
		const entries = await Promise.all(
			relations.map(async (r) => {
				const users = await ctx.db
					.query("playerSkins")
					.withIndex("by_skin", (q) => q.eq("skin_id", r.skin_id))
					.collect();
				const people = await Promise.all(
					users.filter((u) => u.player_id !== player._id).map((u) => ctx.db.get(u.player_id))
				);
				const byId = new Map(people.flatMap((p) => (isLive(p) ? [[p._id as string, p]] : [])));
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
				{ _id: Id<"devices">; name: string; image_url?: string; full_w?: number; full_h?: number }
			>
		> = {};
		for (const card of LINKABLE_CARDS) {
			const id = player.setup?.[card]?.device_id;
			const device = id ? await ctx.db.get(id) : null;
			// A deleted device shows as unlinked: the typed model is still in the setup.
			if (isLive(device)) {
				const { _id, name, image_url, full_w, full_h } = device;
				devices[card] = { _id, name, image_url, full_w, full_h };
			}
		}
		return { ...player, skins, devices };
	}
});

// Previous usernames are curated by admins, so new ones are added but none are dropped.
// With only_if_exists (logins, refreshes) a missing player is not created and null is returned.
export const syncFromOsu = serverMutation({
	args: {
		osu_id: v.number(),
		name: v.string(),
		cover_url: v.optional(v.string()),
		previous_usernames: v.array(v.string()),
		only_if_exists: v.boolean()
	},
	handler: async (ctx, { osu_id, name, cover_url, previous_usernames, only_if_exists }) => {
		const now = Date.now();
		const existing = await findByOsuId(ctx, osu_id);
		// A deleted player stays deleted: logging in again neither restores nor re-creates it.
		if (existing?.deleted_at !== undefined) return null;

		if (existing) {
			await ctx.db.patch(existing._id, {
				name,
				cover_url,
				previous_usernames: mergeUsernames(existing.previous_usernames ?? [], previous_usernames),
				updated_at: now,
				synced_at: now
			});
			return await ctx.db.get(existing._id);
		}

		if (only_if_exists) return null;

		const id = await ctx.db.insert("players", {
			osu_id,
			name,
			cover_url,
			previous_usernames,
			updated_at: now,
			synced_at: now
		});
		return await ctx.db.get(id);
	}
});

export const update = staffMutation("content.edit")({
	args: {
		id: v.string(),
		...playerFields,
		skins: v.array(v.object({ id: v.id("skins"), hidden: v.boolean() }))
	},
	handler: async (ctx, { id, skins, hue, ...fields }) => {
		const playerId = normalizePlayerId(ctx, id);
		const current = await ctx.db.get(playerId);
		if (!current) fail(404, "Player not found");
		// Giving or taking badges is the Owner's call, even for Admins who may edit the rest.
		if (fields.badges !== undefined && !sameValue(fields.badges, current.badges ?? [])) {
			if (!can(ctx.role, "badges.give")) fail(403, "You don't have access");
		}

		await ctx.db.patch(playerId, {
			...fields,
			...(hue !== undefined && { hue: hue ?? undefined }),
			updated_at: Date.now()
		});
		await setPlayerSkins(ctx.db, playerId, skins);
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
		hue: v.optional(v.union(v.number(), v.null()))
	},
	handler: async (ctx, { actor_osu_id, description, bio, links, links_base, tab_order, hue }) => {
		const authUser = await ctx.db
			.query("authUsers")
			.withIndex("by_osu_id", (q) => q.eq("osu_id", actor_osu_id))
			.unique();
		if (!authUser?.player_id) fail(403, "You can only edit your own profile");

		const changes = {
			...(description !== undefined && { description }),
			...(bio !== undefined && { bio }),
			...(tab_order !== undefined && { tab_order }),
			...(hue !== undefined && { hue: hue ?? undefined }),
			...(links !== undefined && { links: links.filter((link) => link.value.trim() !== "") })
		};
		const player = await ctx.db.get(authUser.player_id);
		if (links_base !== undefined && !sameValue(player?.links ?? [], links_base))
			fail(
				409,
				"Your links were changed somewhere else. Reload the page to see them, then edit again."
			);
		// A save that changes nothing leaves the "updated" date alone.
		const unchanged = Object.entries(changes).every(([key, value]) =>
			sameValue(value, player?.[key as keyof typeof changes])
		);
		if (unchanged) return;
		const now = Date.now();
		await ctx.db.patch(authUser.player_id, { ...changes, updated_at: now, edited_at: now });
	}
});

export const reorderOwnSkins = serverMutation({
	args: { actor_osu_id: v.number(), skin_ids: v.array(v.id("skins")) },
	handler: async (ctx, { actor_osu_id, skin_ids }) => {
		const authUser = await ctx.db
			.query("authUsers")
			.withIndex("by_osu_id", (q) => q.eq("osu_id", actor_osu_id))
			.unique();
		const playerId = authUser?.player_id ?? fail(403, "You can only reorder your own skins");

		const rows = await ctx.db
			.query("playerSkins")
			.withIndex("by_player", (q) => q.eq("player_id", playerId))
			.collect();
		if (
			!isSameSet(
				rows.map((r) => r.skin_id),
				skin_ids
			)
		) {
			fail(409, "Your skins changed since the page loaded. Reload and try again");
		}

		const rowOf = new Map(rows.map((r) => [r.skin_id, r]));
		const moved = skin_ids.filter((id, position) => rowOf.get(id)!.position !== position);
		await Promise.all(
			skin_ids.map((id, position) => {
				const row = rowOf.get(id)!;
				if (row.position !== position) return ctx.db.patch(row._id, { position });
			})
		);
		if (moved.length > 0) await ctx.db.patch(playerId, { edited_at: Date.now() });
	}
});

// Merged inside the transaction, so two people editing different cards don't clash.
export const updateSetup = serverMutation({
	args: { actor_osu_id: v.number(), id: v.string(), ...setupPatchFields },
	handler: async (ctx, { actor_osu_id, id, ...patch }) => {
		const playerId = normalizePlayerId(ctx, id);
		const player = await ctx.db.get(playerId);
		if (!player) fail(404, "Player not found");

		if (!can(await roleOf(ctx, actor_osu_id), "content.edit")) {
			const authUser = await ctx.db
				.query("authUsers")
				.withIndex("by_osu_id", (q) => q.eq("osu_id", actor_osu_id))
				.unique();
			if (authUser?.player_id !== playerId) fail(403, "You can only edit your own setup");
		}

		const devices = live(await ctx.db.query("devices").collect());
		const linked = linkPatch(patch, player.setup, devices);
		if ("status" in linked) fail(linked.status, linked.message);

		// A save that changes nothing leaves the "updated" date alone.
		const setup = applySetupPatch(player.setup, linked.patch);
		if (sameValue(setup, player.setup)) return;
		const now = Date.now();
		const self = player.osu_id === actor_osu_id;
		await ctx.db.patch(playerId, { setup, updated_at: now, ...(self && { edited_at: now }) });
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
		const playerId = normalizePlayerId(ctx, id);
		const skinId = ctx.db.normalizeId("skins", skin_id) ?? fail(404, "Skin not found");

		if (!can(await roleOf(ctx, actor_osu_id), "content.edit")) {
			const authUser = await ctx.db
				.query("authUsers")
				.withIndex("by_osu_id", (q) => q.eq("osu_id", actor_osu_id))
				.unique();
			if (authUser?.player_id !== playerId) fail(403, "You can only edit your own skins");
		}

		const relation = await ctx.db
			.query("playerSkins")
			.withIndex("by_player_skin", (q) => q.eq("player_id", playerId).eq("skin_id", skinId))
			.unique();
		if (!relation) fail(404, "This player doesn't use that skin");

		await ctx.db.patch(relation._id, skinPatch(flags));
		const player = await ctx.db.get(playerId);
		if (player?.osu_id === actor_osu_id) await ctx.db.patch(playerId, { edited_at: Date.now() });
	}
});

export const incrementViews = serverMutation({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const player = await ctx.db.get(normalizePlayerId(ctx, id));
		if (!player) fail(404, "Player not found");
		await ctx.db.patch(player._id, { views: (player.views ?? 0) + 1 });
	}
});

export const remove = staffMutation("content.delete")({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const playerId = normalizePlayerId(ctx, id);
		if (!isLive(await ctx.db.get(playerId))) fail(404, "Player not found");
		// Soft: skin links, setup and the login link stay, so the Owner can restore it.
		await ctx.db.patch(playerId, { deleted_at: Date.now(), deleted_by: ctx.actorOsuId });
	}
});
