import * as v from "valibot";
import { api } from "$convex/_generated/api";
import { COOKIE_OPTIONS } from "$lib/server/auth";
import { mutateAsServer } from "$lib/server/convex";
import { parseBody } from "$lib/server/validation";
import type { RequestHandler } from "./$types";

const LocaleBody = v.object({ locale: v.picklist(["en", "pt"], "must be en or pt") });

// Works logged out: the cookie is the choice, and a signed-in account also remembers it.
export const PUT: RequestHandler = async (event) => {
	const body = await parseBody(event.request, LocaleBody);

	event.cookies.set("lang", body.locale, { ...COOKIE_OPTIONS, maxAge: 60 * 60 * 24 * 365 });

	const user = event.locals.user;
	if (user) await mutateAsServer(api.auth.setLocale, { ...body, actor_osu_id: user.osu_id });
	return new Response(null, { status: 204 });
};
