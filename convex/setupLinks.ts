import { v } from "convex/values";
import { internalMutation } from "./_generated/server";
import { normalizeModel } from "./lib/deviceMatch";
import { fail, serverQuery, staffMutation } from "./lib/functions";
import { NOT_A_KEY, relinkSetup, type LinkableCard } from "./lib/setupLinks";
import { isLive, live } from "./lib/live";
import { deviceType } from "./validators";
import type { MutationCtx } from "./_generated/server";

const linkableCard = v.union(
	v.literal("keyboard"),
	v.literal("tablet"),
	v.literal("mouse"),
	v.literal("monitor")
);
const cardRefs = v.array(v.object({ player_id: v.string(), card: linkableCard }));

export const relinkAll = internalMutation({
	args: {},
	handler: async (ctx) => {
		const devices = live(await ctx.db.query("devices").collect());
		for (const player of live(await ctx.db.query("players").collect())) {
			const setup = relinkSetup(player.setup, devices);
			if (setup) await ctx.db.patch(player._id, { setup });
		}
	}
});

export const link = staffMutation("requests.handle")({
	args: {
		device_id: v.string(),
		cards: cardRefs
	},
	handler: async (ctx, { device_id, cards }) => {
		const device = ctx.db.normalizeId("devices", device_id);
		const found = device && (await ctx.db.get(device));
		if (!isLive(found)) fail(404, "errors.device.not_found");

		for (const { player_id, card } of cards) {
			if (found.type !== card) fail(400, NOT_A_KEY[card]);
			const id = ctx.db.normalizeId("players", player_id) ?? fail(404, "errors.player.not_found");
			const player = await ctx.db.get(id);
			if (!isLive(player)) fail(404, "errors.player.not_found");
			const current = player.setup?.[card];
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

async function setIgnored(
	ctx: MutationCtx,
	cards: { player_id: string; card: LinkableCard }[],
	ignored: boolean
) {
	for (const { player_id, card } of cards) {
		const id = ctx.db.normalizeId("players", player_id) ?? fail(404, "errors.player.not_found");
		const player = await ctx.db.get(id);
		if (!isLive(player)) fail(404, "errors.player.not_found");
		const current = player.setup?.[card];
		if (!current) continue;

		const next = { ...current } as typeof current & { ignored?: true };
		if (ignored) next.ignored = true;
		else delete next.ignored;
		await ctx.db.patch(id, { setup: { ...player.setup, [card]: next } });
	}
}

export const ignoreCards = staffMutation("requests.handle")({
	args: { cards: cardRefs },
	handler: (ctx, { cards }) => setIgnored(ctx, cards, true)
});

export const unignoreCards = staffMutation("requests.handle")({
	args: { cards: cardRefs },
	handler: (ctx, { cards }) => setIgnored(ctx, cards, false)
});

export const ignoredModels = serverQuery({
	args: {},
	handler: (ctx) => ctx.db.query("ignoredModels").collect()
});

export const ignoreModel = staffMutation("requests.handle")({
	args: { type: deviceType, model: v.string() },
	handler: async (ctx, { type, model }) => {
		const key = normalizeModel(model);
		if (key === "") fail(400, "errors.device.model_empty");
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

export const unignoreModel = staffMutation("requests.handle")({
	args: { type: deviceType, key: v.string() },
	handler: async (ctx, { type, key }) => {
		const existing = await ctx.db
			.query("ignoredModels")
			.withIndex("by_type_key", (q) => q.eq("type", type).eq("key", key))
			.unique();
		if (existing) await ctx.db.delete(existing._id);
	}
});
