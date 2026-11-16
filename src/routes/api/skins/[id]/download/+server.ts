import { api } from "$convex/_generated/api";
import { mutateAsServer } from "$lib/server/convex";
import { createRateLimiter } from "$lib/server/rate-limit";
import type { RequestHandler } from "./$types";

const rateLimiter = createRateLimiter({ key: "skin-downloads", maxRequests: 5, windowMs: 60_000 });

export const POST: RequestHandler = async (event) => {
	rateLimiter.check(event);
	await mutateAsServer(api.skins.incrementDownloads, { id: event.params.id });
	return new Response(null, { status: 204 });
};
