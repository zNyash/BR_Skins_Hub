import { customMutation, customQuery } from "convex-helpers/server/customFunctions";
import { ConvexError, v } from "convex/values";
import { mutation, query } from "../_generated/server";
import { can, roleOf, type Permission } from "./roles";

export type ErrorData = { status: number; message: string };

export function fail(status: number, message: string): never {
	throw new ConvexError<ErrorData>({ status, message });
}

export function parseAdminIds(raw: string | undefined): Set<number> {
	const ids = (raw ?? "").split(",").map((id) => Number(id.trim()));
	return new Set(ids.filter((id) => Number.isInteger(id) && id > 0));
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
		fail(401, "Invalid server secret");
	}
}

export function isAdmin(osuId: number): boolean {
	return parseAdminIds(process.env.ADMIN_OSU_IDS).has(osuId);
}

function checkAdmin(actorOsuId: number) {
	if (!isAdmin(actorOsuId)) {
		fail(403, "Only admins can do this");
	}
}

const serverOnly = {
	args: { secret: v.string() },
	input: (_ctx: unknown, { secret }: { secret: string }) => {
		checkSecret(secret);
		return { ctx: {}, args: {} };
	}
};

const adminOnly = {
	args: { secret: v.string(), actor_osu_id: v.number() },
	input: (_ctx: unknown, { secret, actor_osu_id }: { secret: string; actor_osu_id: number }) => {
		checkSecret(secret);
		checkAdmin(actor_osu_id);
		return { ctx: {}, args: {} };
	}
};

export const serverQuery = customQuery(query, serverOnly);
export const serverMutation = customMutation(mutation, serverOnly);
export const adminMutation = customMutation(mutation, adminOnly);

/**
 * A function only staff with `permission` may call. The role is looked up here from the actor's osu!
 * id; a role sent by the caller would never be trusted. The handler gets `ctx.role` and
 * `ctx.actorOsuId`.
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
			if (!can(role, permission)) fail(403, "You don't have access");
			return { ctx: { role: role!, actorOsuId: actor_osu_id }, args: {} };
		}
	};
}

export const staffMutation = (permission: Permission) =>
	customMutation(mutation, staffOnly(permission));
export const staffQuery = (permission: Permission) => customQuery(query, staffOnly(permission));
