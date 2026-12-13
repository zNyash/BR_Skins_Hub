import type { FunctionReturnType } from "convex/server";
import type { api } from "$convex/_generated/api";
import type { Doc, Id } from "$convex/_generated/dataModel";

export type AuthUser = {
	osu_id: number;
	role: import("$convex/lib/roles").Role | null;
	/** Has the Translator badge, so can use the dashboard's Translations page. */
	translator: boolean;
	username: string | null;
	player_id: Id<"players"> | null;
	avatar_url: string;
	hue: number | null;
	use_my_color: boolean;
};

export type PlayerWithSkins = NonNullable<FunctionReturnType<typeof api.players.get>>;

export type PlayerSkin = PlayerWithSkins["skins"][number];

export type SkinWithPlayers = FunctionReturnType<typeof api.skins.listWithPlayers>[number];

export type Device = Doc<"devices">;
