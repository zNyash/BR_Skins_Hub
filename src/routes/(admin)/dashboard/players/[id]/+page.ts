import type { EditedPlayer } from "$lib/types";
import { loadItem } from "../../load-item";

export async function load(event) {
	return { item: await loadItem<EditedPlayer>(event, `/api/dashboard/players/${event.params.id}`) };
}
