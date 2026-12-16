export type EditorTab = "profile" | "skins" | "links" | "setup";

const TABS: readonly EditorTab[] = ["profile", "skins", "links", "setup"];

export function parseTab(v: string | null): EditorTab {
	return TABS.find((t) => t === v) ?? "profile";
}
