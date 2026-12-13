import { redirect } from "@sveltejs/kit";
import { visibleSections } from "./sections";

/** Dashboard pages: the login page without a session, home without any section to use. */
export function assertDashboardPage(locals: App.Locals): NonNullable<App.Locals["user"]> {
	const user = locals.user;
	if (!user) redirect(302, "/auth/login");
	if (visibleSections(user.role, user.translator).length === 0) redirect(302, "/");
	return user;
}
