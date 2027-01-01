import { createContext } from "svelte";
import type { DashboardLayout } from "./dashboard-layout";

// Fields are getters: read them where they're used, don't destructure.

export type LayoutContext = {
	layout: DashboardLayout;
	isDesktop: boolean;
	setEditor: (px: number | null) => void;
};

export type ListContext = {
	listHref: () => string;
};

export const [getDashboardLayout, setDashboardLayout] = createContext<LayoutContext>();

export const [getPlayersList, setPlayersList] = createContext<ListContext>();
export const [getSkinsList, setSkinsList] = createContext<ListContext>();
export const [getDevicesList, setDevicesList] = createContext<ListContext>();
