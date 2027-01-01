import {
	getFunctionName,
	type FunctionArgs,
	type FunctionReference,
	type FunctionReturnType
} from "convex/server";
import { HOUR } from "$lib/browser-cache";
import { convex } from "$lib/server/convex";

// Public reads kept by each server instance for a while, so most visits don't reach Convex at
// all. An API write that changes them clears it (see cache-clearing.ts), so the instance that took
// the write shows it at once; other instances catch up when the entry runs out.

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
