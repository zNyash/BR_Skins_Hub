import { lucideIconData } from "@brskins/ui/lucide-icon";
import { assertPermissionPage } from "$lib/server/auth";

const ICONS = [
	"info",
	"triangle-alert",
	"octagon-alert",
	"circle-check",
	"star",
	"heart",
	"download",
	"keyboard",
	"mouse",
	"external-link"
];

// Staff only, and left out of the sidebar: a page for settling how descriptions render.
export async function load({ locals }) {
	assertPermissionPage(locals, "dashboard.home");
	return { icons: await lucideIconData(ICONS) };
}
