import type { SessionClient } from "$convex/lib/sessions";

// What a session row remembers about where it was made: never the IP or the whole user agent.

// Order matters: most browsers also name the ones they're built on.
const BROWSERS: [string, RegExp][] = [
	["Edge", /Edg(e|A|iOS)?\//],
	["Opera", /(OPR|OPT|OPiOS)\//],
	["Samsung Internet", /SamsungBrowser\//],
	["Firefox", /(Firefox|FxiOS)\//],
	["Chrome", /(Chrome|CriOS)\//],
	["Safari", /Version\/.* Safari\//]
];

// Android also says Linux, so it's checked first.
const SYSTEMS: [string, RegExp][] = [
	["iPhone", /iPhone/],
	["iPad", /iPad/],
	["Android", /Android/],
	["Windows", /Windows/],
	["macOS", /Macintosh/],
	["Linux", /Linux/]
];

const MAX_PLACE_LENGTH = 100;

const nameIn = (list: [string, RegExp][], userAgent: string) =>
	list.find(([, pattern]) => pattern.test(userAgent))?.[0];

/** Vercel sends the place URI-encoded; broken encoding reads as unknown. */
function placeFrom(header: string | null): string | undefined {
	if (!header) return undefined;
	try {
		return decodeURIComponent(header).slice(0, MAX_PLACE_LENGTH);
	} catch {
		return undefined;
	}
}

export function readClient(headers: Headers): SessionClient {
	const userAgent = headers.get("user-agent") ?? "";
	const browser = nameIn(BROWSERS, userAgent);
	const os = nameIn(SYSTEMS, userAgent);
	const city = placeFrom(headers.get("x-vercel-ip-city"));
	const country = placeFrom(headers.get("x-vercel-ip-country"));
	return {
		...(browser && { browser }),
		...(os && { os }),
		...(city && { city }),
		...(country && { country })
	};
}
