import { error, type RequestEvent } from "@sveltejs/kit";
import { tRequest } from "$lib/i18n/server";

type RateLimiterOptions = {
	key: string;
	maxRequests: number;
	windowMs: number;
	/** Who a request counts for. Missing = the IP address. */
	by?: (event: RequestEvent) => string;
};

// On Vercel this is the real client ip: the platform overwrites x-forwarded-for.
const clientIp = (event: RequestEvent) => event.getClientAddress();

type Bucket = {
	count: number;
	resetAt: number;
};

const buckets = new Map<string, Bucket>();

function getBucketKey(key: string, who: string, scope?: string): string {
	return scope ? `${key}:${scope}:${who}` : `${key}:${who}`;
}

function cleanupExpiredBuckets() {
	const now = Date.now();
	for (const [key, bucket] of buckets) {
		if (now > bucket.resetAt) buckets.delete(key);
	}
}

export function createRateLimiter({
	key,
	maxRequests,
	windowMs,
	by = clientIp
}: RateLimiterOptions) {
	/** Counts the request; false once its sender is past the limit in this window. */
	function take(
		event: RequestEvent,
		scope?: string
	): { ok: true } | { ok: false; seconds: number } {
		cleanupExpiredBuckets();

		const now = Date.now();
		const bucketKey = getBucketKey(key, by(event), scope);
		const existing = buckets.get(bucketKey);

		if (!existing || now > existing.resetAt) {
			buckets.set(bucketKey, { count: 1, resetAt: now + windowMs });
			return { ok: true };
		}

		existing.count++;
		if (existing.count <= maxRequests) return { ok: true };
		return { ok: false, seconds: Math.ceil((existing.resetAt - now) / 1000) };
	}

	return {
		check(event: RequestEvent, scope?: string) {
			const result = take(event, scope);
			if (!result.ok) {
				// Must be SvelteKit's error(): any other thrown value (like a Response) is treated
				// as a crash and turns into an opaque 500 "Error: {}".
				error(429, tRequest()("errors.rate_limited", { seconds: result.seconds }));
			}
		},
		/** Like check, for routes that answer an over-limit request with something else than a 429. */
		allow(event: RequestEvent, scope?: string): boolean {
			return take(event, scope).ok;
		}
	};
}
