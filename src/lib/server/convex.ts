import { error } from "@sveltejs/kit";
import { ConvexHttpClient } from "convex/browser";
import { ConvexError } from "convex/values";
import { CONVEX_SERVER_SECRET } from "$env/static/private";
import { PUBLIC_CONVEX_URL } from "$env/static/public";
import { tRequest } from "$lib/i18n/server";
import type { FunctionArgs, FunctionReference, FunctionReturnType } from "convex/server";

type WithoutSecret<F extends FunctionReference<"query" | "mutation">> = Omit<
	FunctionArgs<F>,
	"secret"
>;

export const convex = new ConvexHttpClient(PUBLIC_CONVEX_URL);

export async function queryAsServer<F extends FunctionReference<"query">>(
	fn: F,
	args: WithoutSecret<F>
): Promise<FunctionReturnType<F>> {
	try {
		return await convex.query(fn, { ...args, secret: CONVEX_SERVER_SECRET } as FunctionArgs<F>);
	} catch (e) {
		rethrowAsHttpError(e);
	}
}

export async function mutateAsServer<F extends FunctionReference<"mutation">>(
	fn: F,
	args: WithoutSecret<F>
): Promise<FunctionReturnType<F>> {
	try {
		// Without skipQueue the shared client sends one mutation at a time, for every visitor.
		return await convex.mutation(fn, { ...args, secret: CONVEX_SERVER_SECRET } as FunctionArgs<F>, {
			skipQueue: true
		});
	} catch (e) {
		rethrowAsHttpError(e);
	}
}

/** A Convex `fail(status, key, params)` becomes a SvelteKit error in the visitor's language. */
export function rethrowAsHttpError(e: unknown): never {
	if (e instanceof ConvexError) {
		const { data } = e;
		if (typeof data?.status === "number") {
			if (typeof data.key === "string") error(data.status, tRequest()(data.key, data.params));
			// The shape before keys, in case an older deployment still throws it.
			if (typeof data.message === "string") error(data.status, data.message);
		}
	}
	throw e;
}
