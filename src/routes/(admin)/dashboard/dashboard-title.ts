import { pageTitle } from "$lib/meta";

type Named = { _id: string; name: string };
const EDITORS = ["players", "skins", "devices"] as const;

// "Roadmap · Dashboard", or the name of what an editor has open: "NYASH · Dashboard".
export function dashboardTitle(
	pathname: string,
	lists: Record<(typeof EDITORS)[number], Named[]>
): string {
	const [, , section, id] = pathname.split("/");
	if (!section) return pageTitle("Dashboard");
	const editor = EDITORS.find((e) => e === section);
	const item = editor && id ? lists[editor].find((x) => x._id === id) : undefined;
	return `${item?.name ?? section[0].toUpperCase() + section.slice(1)} · Dashboard`;
}
