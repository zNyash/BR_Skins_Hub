import { resolve } from "$app/paths";

export function playerPath(osuId: number) {
	return resolve("/(public)/player/[osuId]", { osuId: String(osuId) });
}
