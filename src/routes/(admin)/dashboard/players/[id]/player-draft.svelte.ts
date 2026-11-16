import { invalidate } from "$app/navigation";
import type { Doc } from "$convex/_generated/dataModel";
import { request } from "$lib/api";
import { hasBlankLink } from "$lib/links";
import type { SkinWithPlayers } from "$lib/types";
import { createDraft } from "../../draft.svelte";
import {
	draftChanged,
	playerPatch,
	playerSkinItems,
	snapshotFromPlayer,
	type PlayerDraft
} from "./player-fields";

/** One editable copy of a player (all tabs). Call it while a component initializes. */
export function createPlayerDraft(player: () => Doc<"players">, skins: () => SkinWithPlayers[]) {
	return createDraft<PlayerDraft>({
		loaded: () => ({
			player: snapshotFromPlayer(player()),
			skins: playerSkinItems(skins(), player()._id)
		}),
		isChanged: (draft, base) => draftChanged($state.snapshot(draft) as PlayerDraft, base),
		problem: (draft) =>
			hasBlankLink(draft.player.links) ? "Fill in or remove the empty link before saving." : null,
		send: (draft, base) =>
			request(`/api/players/${player()._id}`, {
				method: "PATCH",
				body: playerPatch($state.snapshot(draft) as PlayerDraft, base)
			}),
		reload: () => Promise.all([invalidate("app:players"), invalidate("app:skins")]),
		savedMessage: "Player saved"
	});
}
