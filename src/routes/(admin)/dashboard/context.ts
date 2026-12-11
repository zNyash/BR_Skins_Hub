import { createContext } from "svelte";
import type { Doc, Id } from "$convex/_generated/dataModel";
import type { Device, SkinWithPlayers } from "$lib/types";
import type { DashboardLayout } from "./dashboard-layout";

// Fields are getters: read them where they're used, don't destructure.

export type LayoutContext = {
	layout: DashboardLayout;
	isDesktop: boolean;
	setEditor: (px: number | null) => void;
};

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

export const [getPlayersList, setPlayersList] = createContext<PlayersContext>();
export const [getSkinsList, setSkinsList] = createContext<SkinsContext>();
export const [getDevicesList, setDevicesList] = createContext<DevicesContext>();
