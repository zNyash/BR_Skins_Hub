import type { RequestEvent } from "@sveltejs/kit";
import { assertPermissionPage } from "$lib/server/auth";

export function load(event: RequestEvent) {
	assertPermissionPage(event.locals, "dashboard.home");
}
