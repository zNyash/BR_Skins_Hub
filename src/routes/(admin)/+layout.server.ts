import { assertDashboardPage } from "./dashboard/access";

export function load({ locals, depends }) {
	assertDashboardPage(locals);
	// The root layout leaves the dashboard's lines out of the dictionary; staff get them all here.
	depends("app:locale");
	return { dict: locals.dict };
}
