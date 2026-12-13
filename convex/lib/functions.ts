import { customMutation, customQuery } from "convex-helpers/server/customFunctions";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { can, roleOf, type Permission } from "./roles";
import { isTranslator } from "./translator";

export type ErrorParams = Record<string, string | number>;
/** `key` is a dictionary key ("errors.…"); SvelteKit turns it into the visitor's language. */
export type ErrorData = { status: number; key: string; params?: ErrorParams };

export function fail(status: number, key: string, params?: ErrorParams): never {
	throw new ConvexError<ErrorData>(params ? { status, key, params } : { status, key });
}

/** Compares every character even after a mismatch, so response time doesn't hint at how much matched. */
export function secretsMatch(given: string, expected: string): boolean {
	if (!expected) return false;
	let diff = given.length ^ expected.length;
	for (let i = 0; i < expected.length; i++) {
		diff |= (given.charCodeAt(i) || 0) ^ expected.charCodeAt(i);
	}
	return diff === 0;
}

function checkSecret(secret: string) {
	if (!secretsMatch(secret, process.env.CONVEX_SERVER_SECRET ?? "")) {
		fail(401, "errors.access.server_secret");
	}
}

const serverOnly = {
	args: { secret: v.string() },
	input: (_ctx: unknown, { secret }: { secret: string }) => {
		checkSecret(secret);
		return { ctx: {}, args: {} };
	}
};

export const serverQuery = customQuery(query, serverOnly);
export const serverMutation = customMutation(mutation, serverOnly);

/**
 * A function only staff with `permission` may call. The role is looked up here from the actor's osu!
 * id; a role sent by the caller would never be trusted. The handler gets `ctx.role` (null for a
 * Translator with no role), `ctx.translator` and `ctx.actorOsuId`.
 */
function staffOnly(permission: Permission) {
	return {
		args: { secret: v.string(), actor_osu_id: v.number() },
		input: async (
			ctx: Parameters<typeof roleOf>[0],
			{ secret, actor_osu_id }: { secret: string; actor_osu_id: number }
		) => {
			checkSecret(secret);
			const role = await roleOf(ctx, actor_osu_id);
			const translator = await isTranslator(ctx, actor_osu_id);
			if (!can(role, permission, translator)) fail(403, "errors.access.denied");
			// `role` is null only for a translator on translations.edit
			return { ctx: { role, translator, actorOsuId: actor_osu_id }, args: {} };
		}
	};
}

export const staffMutation = (permission: Permission) =>
	customMutation(mutation, staffOnly(permission));
export const staffQuery = (permission: Permission) => customQuery(query, staffOnly(permission));
