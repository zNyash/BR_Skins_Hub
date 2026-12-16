export type ProfileTab = "skins" | "about" | "setup";

export type TabId = ProfileTab | "settings";

export type TabContent = Record<ProfileTab, boolean>;

export const DEFAULT_TABS: readonly ProfileTab[] = ["skins", "about", "setup"];

const isTab = (value: string): value is ProfileTab => (DEFAULT_TABS as string[]).includes(value);

/**
 * The full tab order from what's stored. Stored data can be old or partial (a tab added later,
 * a duplicate), so keep the known tabs in their stored order and append whatever is missing.
 */
export function resolveTabs(stored?: readonly string[] | null): ProfileTab[] {
	const order = new Set<ProfileTab>();
	for (const tab of stored ?? []) if (isTab(tab)) order.add(tab);
	for (const tab of DEFAULT_TABS) order.add(tab);
	return [...order];
}

export function hasDescription(description?: string | null): boolean {
	return Boolean(description?.trim());
}

/**
 * The tabs a profile shows and which one a `?tab=` opens. Visitors only see tabs with content;
 * `showAll` (the owner editing) shows every tab. Settings is the owner's own tab: always last,
 * never part of the stored order. An unknown or hidden request falls back to the first tab.
 */
export function profileTabs({
	order,
	content,
	isOwner,
	showAll
}: {
	order: readonly ProfileTab[];
	content: TabContent;
	isOwner: boolean;
	showAll: boolean;
}) {
	const visible = showAll ? [...order] : order.filter((tab) => content[tab]);
	const all: TabId[] = isOwner ? [...visible, "settings"] : visible;
	return {
		visible,
		pick: (requested: string | null): TabId =>
			requested !== null && (all as string[]).includes(requested) ? (requested as TabId) : all[0]
	};
}
