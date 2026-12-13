import type { PlayerWithSkins } from "$lib/types";
import { createDraft } from "$lib/unsaved/draft.svelte";
import { sendSetup } from "./save-setup";

type MainInput = "tablet" | "mouse";

/**
 * Which card is the main input. It belongs to the whole setup, not one card, so the tablet's and
 * the mouse's switches share this one draft: turning one on turns the other off before anything is
 * saved, and Save sends it once.
 */
export function createMainInput(player: () => PlayerWithSkins) {
	const main = createDraft<MainInput | null>({
		loaded: () => player().setup?.main_input ?? null,
		isChanged: (draft, base) => draft !== base,
		send: (draft) => sendSetup(player()._id, { main_input: draft })
	});
	return {
		is: (card: MainInput) => main.draft === card,
		set(card: MainInput, on: boolean) {
			if (on) main.draft = card;
			else if (main.draft === card) main.draft = null;
		},
		isDirty: main.isDirty,
		reset: main.reset,
		save: main.save,
		status: main.status
	};
}

export type MainInputDraft = ReturnType<typeof createMainInput>;
