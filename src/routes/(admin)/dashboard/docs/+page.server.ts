import { lucideIconData } from "@brskins/ui/lucide-icon";
import { bioIconNames, renderBio } from "$lib/bio/render";
import { BIO_REFERENCE, bioReference } from "$lib/bio/reference";
import { tFor } from "$lib/i18n/server";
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

// Staff only, Docs at the bottom of the sidebar: the tag reference, each example through the real
// renderer, above the hand-built mockups that settled the look.
export async function load({ locals }) {
	assertPermissionPage(locals, "dashboard.home");
	const examples = BIO_REFERENCE.flatMap((g) => g.tags.map((t) => t.example));
	const icons = await lucideIconData([...new Set([...ICONS, ...examples.flatMap(bioIconNames)])]);
	const t = tFor(locals);
	const reference = bioReference(t).map((group) => ({
		...group,
		tags: group.tags.map((tag) => ({
			...tag,
			html: renderBio(tag.example, { icon: (name) => icons[name], t })
		}))
	}));
	return { icons, reference };
}
