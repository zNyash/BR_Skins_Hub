import { type RequestEvent } from "@sveltejs/kit";
import { redirect } from "@sveltejs/kit";
import { COOKIE_OPTIONS, SESSION_COOKIE } from "$lib/server/auth";

export async function POST(event: RequestEvent) {
	event.cookies.delete(SESSION_COOKIE, COOKIE_OPTIONS);
	redirect(302, "/");
}
