import type { RequestEvent } from "@sveltejs/kit";
import { assertDashboardPage } from "./dashboard/access";

export function load(event: RequestEvent) {
	assertDashboardPage(event.locals);
}
