import { pageTitle } from "$lib/meta";
import { english, type Translate } from "$lib/i18n/english";
import { SECTIONS } from "./sections";

type Named = { _id: string; name: string };
const EDITORS = ["players", "skins", "devices"] as const;

// "Roadmap · Dashboard", or the name of what an editor has open: "NYASH · Dashboard".
export function dashboardTitle(
	pathname: string,
	lists: Record<(typeof EDITORS)[number], Named[]>,
	t: Translate = english
): string {
	const [, , section, id] = pathname.split("/");
	if (!section) return pageTitle(t("dashboard.title"));
	const editor = EDITORS.find((e) => e === section);
	const item = editor && id ? lists[editor].find((x) => x._id === id) : undefined;
	const label = SECTIONS.find((s) => s.id === section)?.label;
	const name = item?.name ?? (label ? t(label) : section[0].toUpperCase() + section.slice(1));
	return `${name} · ${t("dashboard.title")}`;
}
