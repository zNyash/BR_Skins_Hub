export type ProfileTab = "skins" | "about" | "setup";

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
 * `showAll` (the owner editing) shows every tab. An unknown or hidden request falls back to the first tab.
 */
export function profileTabs({
	order,
	content,
	showAll
}: {
	order: readonly ProfileTab[];
	content: TabContent;
	showAll: boolean;
}) {
	const visible = showAll ? [...order] : order.filter((tab) => content[tab]);
	return {
		visible,
		pick: (requested: string | null): ProfileTab =>
			requested !== null && (visible as string[]).includes(requested)
				? (requested as ProfileTab)
				: visible[0]
	};
}
