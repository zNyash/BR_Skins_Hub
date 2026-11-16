import type { FunctionReturnType } from "convex/server";
import type { api } from "$convex/_generated/api";
import type { Doc, Id } from "$convex/_generated/dataModel";

export type AuthUser = {
	osu_id: number;
	is_admin: boolean;
	username: string | null;
	player_id: Id<"players"> | null;
	avatar_url: string;
	/** The user's player color, used for the site theme outside profile pages. */
	hue: number | null;
	/** "Use my color across the site" (on unless the user turned it off). */
	use_my_color: boolean;
};

/** A player with the skins they use (players.get). */
export type PlayerWithSkins = NonNullable<FunctionReturnType<typeof api.players.get>>;

/** A skin on a player's page: `order` is its place in the custom order, `hidden` if the player hid it. */
export type PlayerSkin = PlayerWithSkins["skins"][number];

/** A skin with the players using it (skins.listWithPlayers). */
export type SkinWithPlayers = FunctionReturnType<typeof api.skins.listWithPlayers>[number];

/** A catalog device (devices.list). */
export type Device = Doc<"devices">;
