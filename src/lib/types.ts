import type { FunctionReturnType } from "convex/server";
import type { api } from "$convex/_generated/api";
import type { Look } from "$lib/look";
import type { Doc, Id } from "$convex/_generated/dataModel";

export type AuthUser = {
	osu_id: number;
	role: import("$convex/lib/roles").Role | null;
	/** Has the Translator badge, so can use the dashboard's Translations page. */
	translator: boolean;
	username: string | null;
	player_id: Id<"players"> | null;
	avatar_url: string;
	/** The viewer's own look: their page's hue, color strength and theme. */
	look: Look;
	use_my_color: boolean;
	replace_others: boolean;
};

/** The counts live in their own tables; pages get them added back (src/lib/server/counts.ts). */
type WithDownloads = { download_count: number };

/** A skin as pages see it: with its download count. */
export type Skin = Doc<"skins"> & WithDownloads;

type RawPlayerWithSkins = NonNullable<FunctionReturnType<typeof api.players.get>>;

export type PlayerWithSkins = Omit<RawPlayerWithSkins, "skins"> & {
	views: number;
	skins: (RawPlayerWithSkins["skins"][number] & WithDownloads)[];
};

export type PlayerSkin = PlayerWithSkins["skins"][number];

/** What Settings edits of your own player page. */
export type OwnPageSettings = {
	name: string;
	links: NonNullable<PlayerWithSkins["links"]>;
	disabled_at?: number;
};

export type SkinWithPlayers = FunctionReturnType<typeof api.skins.listWithPlayers>[number] &
	WithDownloads;

type RawDashboardLists = FunctionReturnType<typeof api.dashboard.lists>;

/** A player in the dashboard's lists: everything but the About text, which only the editor loads. */
export type DashboardPlayer = RawDashboardLists["players"][number] & { views: number };

/** A skin in the dashboard's lists and its editor: its players by name only. */
export type DashboardSkin = RawDashboardLists["skins"][number] & WithDownloads;

export type DashboardLists = {
	players: DashboardPlayer[];
	skins: DashboardSkin[];
	ignored_models: FunctionReturnType<typeof api.setupLinks.ignoredModels>;
};

/** What the player editor loads: the whole player and their skins, in the page's order. */
export type EditedPlayer = NonNullable<FunctionReturnType<typeof api.dashboard.player>>;

export type Device = Doc<"devices">;

/** One login, as the Sessions list shows it. */
export type SessionItem = {
	id: string;
	browser: string | null;
	os: string | null;
	city: string | null;
	country: string | null;
	created_at: number;
	last_used_at: number;
	current: boolean;
};
