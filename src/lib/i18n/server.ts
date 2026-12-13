import { getRequestEvent } from "$app/server";
import type { TKey } from "./dict";
import { translate } from "./core";
import { english } from "./english";

export function tFor(
	locals: App.Locals
): (key: TKey, params?: Record<string, string | number>) => string {
	return (key, params) => translate(locals.dict, locals.locale, key, params);
}

/**
 * `tFor` for the request being handled, so helpers don't need `locals` passed down. English outside
 * a request (unit tests) or before hooks.server.ts picked the language.
 */
export function tRequest(): ReturnType<typeof tFor> {
	let locals: App.Locals | undefined;
	try {
		locals = getRequestEvent().locals;
	} catch {
		return english;
	}
	return locals.dict ? tFor(locals) : english;
}
