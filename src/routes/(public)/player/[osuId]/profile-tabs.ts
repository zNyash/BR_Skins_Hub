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

export function visibleTabs(
	order: readonly ProfileTab[],
	content: TabContent,
	isOwner: boolean
): ProfileTab[] {
	return isOwner ? [...order] : order.filter((tab) => content[tab]);
}

export function hasDescription(description?: string | null): boolean {
	return Boolean(description?.trim());
}

export function pickTab(requested: string | null, visible: readonly TabId[]): TabId {
	return requested !== null && (visible as string[]).includes(requested)
		? (requested as TabId)
		: visible[0];
}

/** Settings is the owner's own tab: always last, never part of the stored order. */
export function withSettings(visible: readonly ProfileTab[], isOwner: boolean): TabId[] {
	return isOwner ? [...visible, "settings"] : [...visible];
}
