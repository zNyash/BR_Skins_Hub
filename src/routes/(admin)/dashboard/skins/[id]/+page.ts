import type { DashboardSkin } from "$lib/types";
import { loadItem } from "../../load-item";

export async function load(event) {
	return { item: await loadItem<DashboardSkin>(event, `/api/dashboard/skins/${event.params.id}`) };
}
