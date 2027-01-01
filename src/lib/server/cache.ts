import {
	getFunctionName,
	type FunctionArgs,
	type FunctionReference,
	type FunctionReturnType
} from "convex/server";
import { convex } from "$lib/server/convex";

// Public reads kept by each server instance for a while, so most visits don't reach Convex at
// all. An API write that changes them clears it (see cache-clearing.ts), so the instance that took
// the write shows it at once; other instances catch up when the entry runs out.

/** How long things are kept, in seconds: lists and counts for an hour, single pages for 5 min. */
export const HOUR = 60 * 60;
export const FIVE_MINUTES = 5 * 60;

const store = new Map<string, { until: number; value: Promise<unknown> }>();

export function cachedQuery<F extends FunctionReference<"query", "public">>(
	fn: F,
	args: FunctionArgs<F>,
	seconds = HOUR
): Promise<FunctionReturnType<F>> {
	const key = getFunctionName(fn) + JSON.stringify(args);
	const hit = store.get(key);
	if (hit && Date.now() < hit.until) return hit.value as Promise<FunctionReturnType<F>>;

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
	store.set(key, { until: Date.now() + seconds * 1000, value });
	return value;
}

export function clearCache() {
	store.clear();
}

/** Headers for a public page seen by a logged-out visitor: their browser keeps it this long. */
export const browserCache = (seconds: number) => ({
	"cache-control": `private, max-age=${seconds}`,
	// Logging in or switching the language changes the cookies, so the browser asks again.
	vary: "Cookie"
});
