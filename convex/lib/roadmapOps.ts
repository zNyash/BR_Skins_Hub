// The roadmap's writes, shared by the page's admin mutations (convex/roadmap.ts) and the CLI's
// internal ones (convex/roadmapCli.ts). Every one touches only `roadmapCards`.

import { v, type ObjectType, type Validator } from "convex/values";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { roadmapSize, roadmapStage } from "../validators";
import { fail } from "./functions";
import {
	buildBoard,
	canPlace,
	deletionPlan,
	groupPlan,
	isIconName,
	isReady,
	progress,
	stageChange,
	ungroupPlan,
	type Card
} from "./roadmap";

const cardId = v.id("roadmapCards");

export const createArgs = {
	title: v.string(),
	stage: v.optional(roadmapStage),
	parent_id: v.optional(cardId),
	summary: v.optional(v.string()),
	notes: v.optional(v.string()),
	size: v.optional(roadmapSize),
	/** Put it first in its column or parent instead of last. */
	first: v.optional(v.boolean())
};
// null clears a field: JSON drops undefined, so it can't say "remove this".
const clearable = <T extends Validator<unknown, "required">>(x: T) =>
	v.optional(v.union(x, v.null()));
export const updateArgs = {
	id: cardId,
	patch: v.object({
		title: v.optional(v.string()),
		summary: clearable(v.string()),
		notes: clearable(v.string()),
		size: clearable(roadmapSize),
		spec: clearable(v.string()),
		plan: clearable(v.string()),
		pr: clearable(v.number()),
		needs: v.optional(v.array(cardId)),
		done: v.optional(v.boolean()),
		show_inside: v.optional(v.boolean()),
		icon: clearable(v.string())
	})
};
export const moveArgs = {
	id: cardId,
	parent_id: v.union(cardId, v.null()),
	stage: v.optional(roadmapStage),
	rank: v.number()
};
export const groupArgs = { dragged: cardId, target: cardId, title: v.optional(v.string()) };
export const idArgs = { id: cardId };

async function allCards(ctx: QueryCtx): Promise<Card[]> {
	return (await ctx.db.query("roadmapCards").collect()) as Card[];
}

async function getCard(ctx: QueryCtx, id: Id<"roadmapCards">): Promise<Doc<"roadmapCards">> {
	return (await ctx.db.get(id)) ?? fail(404, "errors.roadmap.card_not_found");
}

const asId = (id: string) => id as Id<"roadmapCards">;

/** The rank after the last sibling: top-level cards in a stage, or a parent's children. */
function edgeRank(cards: Card[], parent: string | null, stage: string, first: boolean): number {
	const siblings = cards.filter((c) =>
		parent ? c.parent_id === parent : !c.parent_id && c.stage === stage
	);
	if (!siblings.length) return 0;
	const ranks = siblings.map((c) => c.rank);
	return first ? Math.min(...ranks) - 1 : Math.max(...ranks) + 1;
}

export async function create(
	ctx: MutationCtx,
	{ first, ...input }: ObjectType<typeof createArgs>
): Promise<Id<"roadmapCards">> {
	const title = input.title.trim() || fail(400, "errors.roadmap.title_required");
	const cards = await allCards(ctx);
	if (input.parent_id) await getCard(ctx, input.parent_id);
	// A new card has nothing under it, so it fits anywhere a loose card would.
	const probe = { _id: "new", title, stage: "ideas" as const, rank: 0 };
	if (input.parent_id && !canPlace([...cards, probe], "new", input.parent_id)) {
		fail(400, "errors.roadmap.too_deep");
	}
	const stage = input.stage ?? "ideas";
	return ctx.db.insert("roadmapCards", {
		...input,
		title,
		stage,
		rank: edgeRank(cards, input.parent_id ?? null, stage, !!first),
		created_at: Date.now(),
		...(stage === "shipped" ? { shipped_at: Date.now() } : {})
	});
}

export async function update(ctx: MutationCtx, { id, patch }: ObjectType<typeof updateArgs>) {
	await getCard(ctx, id);
	if (patch.title !== undefined && !patch.title.trim()) fail(400, "errors.roadmap.title_required");
	if (patch.icon && !isIconName(patch.icon)) fail(400, "errors.roadmap.bad_icon");
	if (patch.needs) {
		if (patch.needs.includes(id)) fail(400, "errors.roadmap.needs_itself");
		for (const need of patch.needs) await getCard(ctx, need);
	}
	const fields = Object.fromEntries(
		Object.entries(patch).map(([key, value]) => [key, value ?? undefined])
	) as Partial<Doc<"roadmapCards">>;
	const doneAt = patch.done === undefined ? {} : { done_at: patch.done ? Date.now() : undefined };
	await ctx.db.patch(id, { ...fields, ...doneAt });
}

export async function move(
	ctx: MutationCtx,
	{ id, parent_id, stage, rank }: ObjectType<typeof moveArgs>
) {
	const card = await getCard(ctx, id);
	if (parent_id) await getCard(ctx, parent_id);
	if (!canPlace(await allCards(ctx), id, parent_id)) fail(400, "errors.roadmap.too_deep");

	if (parent_id) {
		// A card inside a feature has no stage of its own, so it isn't shipped by itself.
		await ctx.db.patch(id, { parent_id, rank, shipped_at: undefined });
		return;
	}
	const next = stage ?? card.stage;
	const shipped = next === card.stage && !card.parent_id ? {} : stageChange(next, Date.now());
	await ctx.db.patch(id, { parent_id: undefined, rank, stage: next, ...shipped });
}

export async function group(
	ctx: MutationCtx,
	{ dragged, target, title }: ObjectType<typeof groupArgs>
): Promise<Id<"roadmapCards">> {
	const cards = await allCards(ctx);
	const plan = groupPlan(cards, dragged, target);
	if (!plan) fail(400, "errors.roadmap.cant_group");

	if (plan.kind === "append") {
		const rank = edgeRank(cards, plan.parent, "", false);
		await ctx.db.patch(dragged, { parent_id: asId(plan.parent), rank, shipped_at: undefined });
		return asId(plan.parent);
	}
	const t = await getCard(ctx, target);
	const feature = await ctx.db.insert("roadmapCards", {
		title: title?.trim() || t.title,
		stage: plan.stage,
		rank: plan.rank,
		created_at: Date.now(),
		...(plan.stage === "shipped" ? { shipped_at: Date.now() } : {})
	});
	for (const [i, child] of plan.children.entries()) {
		await ctx.db.patch(asId(child), { parent_id: feature, rank: i, shipped_at: undefined });
	}
	return feature;
}

export async function ungroup(ctx: MutationCtx, { id }: ObjectType<typeof idArgs>) {
	await getCard(ctx, id);
	const plan = ungroupPlan(await allCards(ctx), id);
	for (const m of plan.moves) {
		await ctx.db.patch(asId(m.id), {
			parent_id: m.parent_id ? asId(m.parent_id) : undefined,
			rank: m.rank,
			stage: m.stage,
			...(m.parent_id ? {} : stageChange(m.stage, Date.now()))
		});
	}
	for (const s of plan.stripNeeds) await ctx.db.patch(asId(s.id), { needs: s.needs.map(asId) });
	await ctx.db.delete(asId(plan.remove));
}

export async function remove(ctx: MutationCtx, { id }: ObjectType<typeof idArgs>) {
	await getCard(ctx, id);
	const plan = deletionPlan(await allCards(ctx), id);
	for (const s of plan.stripNeeds) await ctx.db.patch(asId(s.id), { needs: s.needs.map(asId) });
	for (const gone of plan.remove) await ctx.db.delete(asId(gone));
}

/** The whole board as the CLI reads it: columns of nested cards, each with progress and readiness. */
export async function listBoard(ctx: QueryCtx) {
	const cards = await allCards(ctx);
	const annotate = (c: ReturnType<typeof buildBoard>["ideas"][number]): unknown => ({
		...c,
		ready: isReady(cards, c._id),
		progress: progress(cards, c._id),
		children: c.children.map(annotate)
	});
	const board = buildBoard(cards);
	return Object.fromEntries(
		Object.entries(board).map(([stage, col]) => [stage, col.map(annotate)])
	);
}

export { allCards };
