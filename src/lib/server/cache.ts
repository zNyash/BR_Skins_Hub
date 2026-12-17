import {
	getFunctionName,
	type FunctionArgs,
	type FunctionReference,
	type FunctionReturnType
} from "convex/server";
import { convex } from "$lib/server/convex";

// Public reads that load whole tables, kept for an hour by each server instance so most visits
// don't reach Convex at all. Any write through an API route clears it (see hooks.server.ts), so
// the instance that took the write shows it at once; other instances catch up within the hour.

const TTL_MS = 60 * 60 * 1000;

const store = new Map<string, { at: number; value: Promise<unknown> }>();

export function cachedQuery<F extends FunctionReference<"query", "public">>(
	fn: F,
	args: FunctionArgs<F>
): Promise<FunctionReturnType<F>> {
	const key = getFunctionName(fn) + JSON.stringify(args);
	const hit = store.get(key);
	if (hit && Date.now() - hit.at < TTL_MS) return hit.value as Promise<FunctionReturnType<F>>;

	const value = convex.query(fn, args).then(
		(result) => {
			// A miss (an unknown id) isn't kept, so made-up urls can't fill the memory.
			if (result === null) store.delete(key);
			return result;
		},
		(e) => {
			store.delete(key);
			throw e;
		}
	);
	store.set(key, { at: Date.now(), value });
	return value;
}

export function clearCache() {
	store.clear();
}

/** Headers for a public page seen by a logged-out visitor: their browser keeps it for an hour. */
export const BROWSER_CACHE_HEADERS = {
	"cache-control": "private, max-age=3600",
	// Logging in or switching the language changes the cookies, so the browser asks again.
	vary: "Cookie"
};
