import { type RequestEvent } from "@sveltejs/kit";
import { redirect } from "@sveltejs/kit";
import { SESSION_COOKIE } from "$lib/server/auth";

export async function POST(event: RequestEvent) {
	event.cookies.delete(SESSION_COOKIE, { path: "/" });
	redirect(302, "/");
}
