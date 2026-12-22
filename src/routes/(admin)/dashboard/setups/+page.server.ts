import { assertPermissionPage } from "$lib/server/auth";

// The lists come from the dashboard layout; this only gates the page.
export function load({ locals }) {
	assertPermissionPage(locals, "requests.handle");
	return {};
}
