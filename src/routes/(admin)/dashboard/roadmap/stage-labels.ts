import type { Stage } from "$convex/lib/roadmap";
import type { TKey } from "$lib/i18n/dict";

/** A stage's name on the board, as a dictionary key. */
export const STAGE_LABELS: Record<Stage, TKey> = {
	ideas: "dashboard.roadmap.stage.ideas",
	backlog: "dashboard.roadmap.stage.backlog",
	planning: "dashboard.roadmap.stage.planning",
	building: "dashboard.roadmap.stage.building",
	shipped: "dashboard.roadmap.stage.shipped"
};
