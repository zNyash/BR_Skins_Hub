import { v } from "convex/values";
import type { MutationCtx } from "./_generated/server";
import { internalMutation } from "./_generated/server";
import { normalizeModel } from "./lib/deviceMatch";
import { adminMutation, fail, serverQuery } from "./lib/functions";
import { relinkSetup, type LinkableCard } from "./lib/setupLinks";
import { deviceType } from "./validators";

const linkableCard = v.union(
	v.literal("keyboard"),
	v.literal("tablet"),
	v.literal("mouse"),
	v.literal("monitor")
);
const cardRefs = v.array(v.object({ player_id: v.string(), card: linkableCard }));

/** Links every unlinked card whose typed model now matches a catalog device. Run after the catalog changes. */
export const relinkAll = internalMutation({
	args: {},
	handler: async (ctx) => {
		const devices = await ctx.db.query("devices").collect();
		for (const player of await ctx.db.query("players").collect()) {
			const setup = relinkSetup(player.setup, devices);
			if (setup) await ctx.db.patch(player._id, { setup });
		}
	}
});

/** Dashboard: points players' cards at one device by hand. Stays unlinked-by-match; the flag is cleared. */
export const link = adminMutation({
	args: {
		device_id: v.string(),
		cards: cardRefs
	},
	handler: async (ctx, { device_id, cards }) => {
		const device = ctx.db.normalizeId("devices", device_id);
		const found = device && (await ctx.db.get(device));
		if (!found) fail(404, "Device not found");

		for (const { player_id, card } of cards) {
			if (found.type !== card) fail(400, `That device isn't a ${card}`);
			const id = ctx.db.normalizeId("players", player_id) ?? fail(404, "Player not found");
			const player = await ctx.db.get(id);
			if (!player) fail(404, "Player not found");
			const current = player.setup?.[card];
			// The card was removed meanwhile.
			if (!current) continue;

			const next = { ...current, device_id: found._id } as typeof current & {
				link?: "manual";
				ignored?: true;
			};
			delete next.link;
			delete next.ignored;
			await ctx.db.patch(id, { setup: { ...player.setup, [card]: next } });
		}
	}
});

/** Sets or clears the `ignored` flag on players' cards. A card removed meanwhile is skipped. */
async function setIgnored(
	ctx: MutationCtx,
	cards: { player_id: string; card: LinkableCard }[],
	ignored: boolean
) {
	for (const { player_id, card } of cards) {
		const id = ctx.db.normalizeId("players", player_id) ?? fail(404, "Player not found");
		const player = await ctx.db.get(id);
		if (!player) fail(404, "Player not found");
		const current = player.setup?.[card];
		if (!current) continue;

		const next = { ...current } as typeof current & { ignored?: true };
		if (ignored) next.ignored = true;
		else delete next.ignored;
		await ctx.db.patch(id, { setup: { ...player.setup, [card]: next } });
	}
}

/** Dashboard "Ignore": hides these cards until their players save them again. */
export const ignoreCards = adminMutation({
	args: { cards: cardRefs },
	handler: (ctx, { cards }) => setIgnored(ctx, cards, true)
});

export const unignoreCards = adminMutation({
	args: { cards: cardRefs },
	handler: (ctx, { cards }) => setIgnored(ctx, cards, false)
});

/** The typed models hidden for every player. */
export const ignoredModels = serverQuery({
	args: {},
	handler: (ctx) => ctx.db.query("ignoredModels").collect()
});

/** Dashboard "Ignore forever": hides every unlinked card with this typed model, now and later. */
export const ignoreModel = adminMutation({
	args: { type: deviceType, model: v.string() },
	handler: async (ctx, { type, model }) => {
		const key = normalizeModel(model);
		if (key === "") fail(400, "The model is empty");
		const existing = await ctx.db
			.query("ignoredModels")
			.withIndex("by_type_key", (q) => q.eq("type", type).eq("key", key))
			.unique();
		if (existing) return;
		await ctx.db.insert("ignoredModels", {
			type,
			key,
			label: model.trim().toUpperCase(),
			ignored_at: Date.now()
		});
	}
});

export const unignoreModel = adminMutation({
	args: { type: deviceType, key: v.string() },
	handler: async (ctx, { type, key }) => {
		const existing = await ctx.db
			.query("ignoredModels")
			.withIndex("by_type_key", (q) => q.eq("type", type).eq("key", key))
			.unique();
		if (existing) await ctx.db.delete(existing._id);
	}
});
