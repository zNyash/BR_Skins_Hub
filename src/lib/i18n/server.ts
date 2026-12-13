import { getRequestEvent } from "$app/server";
import type { TKey } from "./dict";
import { translate } from "./core";

export function tFor(
	locals: App.Locals
): (key: TKey, params?: Record<string, string | number>) => string {
	return (key, params) => translate(locals.dict, locals.locale, key, params);
}

/** `tFor` for the request being handled, so helpers don't need `locals` passed down. */
export function tRequest(): ReturnType<typeof tFor> {
	return tFor(getRequestEvent().locals);
}
