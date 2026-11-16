import { createContext } from "svelte";
import type { Doc, Id } from "$convex/_generated/dataModel";
import type { Device, SkinWithPlayers } from "$lib/types";
import type { DashboardLayout } from "./dashboard-layout";

// Shared between the dashboard layouts and the pages and components under them.
// Fields are getters: read them where they're used, don't destructure.

/** Set by the dashboard layout: the saved pane widths and the current breakpoint. */
export type LayoutContext = {
	layout: DashboardLayout;
	isDesktop: boolean;
	setEditor: (px: number | null) => void;
};

/** What the editor pages read from a list layout (the stepper walks the filtered, sorted list). */
type ListContext<T> = {
	results: T[];
	openCreator: () => void;
	listHref: () => string;
};

export type PlayersContext = ListContext<Doc<"players">> & {
	skinCounts: Map<Id<"players">, number>;
};
export type SkinsContext = ListContext<SkinWithPlayers>;
export type DevicesContext = ListContext<Device>;

export const [getDashboardLayout, setDashboardLayout] = createContext<LayoutContext>();

/** The list layouts' search, so editor tab links keep what was just typed (page.url lags). */
export const [getDashboardQuery, setDashboardQuery] = createContext<{ value: string }>();

export const [getPlayersList, setPlayersList] = createContext<PlayersContext>();
export const [getSkinsList, setSkinsList] = createContext<SkinsContext>();
export const [getDevicesList, setDevicesList] = createContext<DevicesContext>();
