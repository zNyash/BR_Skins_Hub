import * as v from "valibot";
import { SIZES, STAGES, isIconName } from "$convex/lib/roadmap";
import { convexId, trimmedString } from "$lib/server/schemas";
import type { Id } from "$convex/_generated/dataModel";

const stage = v.picklist(STAGES, "must be a roadmap stage");
const cardId = v.pipe(
	convexId,
	v.transform((id) => id as Id<"roadmapCards">)
);
// null clears the field.
const clearableText = v.nullish(v.pipe(v.string(), v.trim()));

export const CreateBody = v.object({
	title: trimmedString,
	stage: v.optional(stage),
	parent_id: v.optional(cardId),
	summary: v.optional(v.pipe(v.string(), v.trim())),
	notes: v.optional(v.string()),
	size: v.optional(v.picklist(SIZES, "must be a size from S to XL")),
	first: v.optional(v.boolean())
});

export const UpdateBody = v.object({
	title: v.optional(trimmedString),
	summary: clearableText,
	notes: v.nullish(v.string()),
	size: v.nullish(v.picklist(SIZES, "must be a size from S to XL")),
	spec: clearableText,
	plan: clearableText,
	pr: v.nullish(v.pipe(v.number(), v.integer("must be a whole number"), v.minValue(1))),
	needs: v.optional(v.array(cardId)),
	done: v.optional(v.boolean()),
	show_inside: v.optional(v.boolean()),
	icon: v.nullish(v.pipe(v.string(), v.check(isIconName, "must be a Lucide icon name")))
});

export const MoveBody = v.object({
	parent_id: v.nullable(cardId),
	stage: v.optional(stage),
	rank: v.number()
});

export const GroupBody = v.object({
	target: cardId,
	title: v.optional(v.pipe(v.string(), v.trim()))
});

export const toCardId = (id: string) => id as Id<"roadmapCards">;
