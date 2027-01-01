/** What the numbers beside the tablet drawing say, for the profile and the dashboard's preview. */

import type { Translate } from "$lib/i18n/english";
import { pixelsPerMm, shapeVsScreen, tabletUsedPercent, type Setup, type Tablet } from "./setup";
import { tabletGraph } from "./tablet-graph";

type Monitor = Setup["monitor"];

export const ratioText = (n: number) => `${n.toFixed(2)} : 1`;

export function tabletUsedTile(tablet: Tablet, t: Translate) {
	const percent = tabletUsedPercent(tablet);
	if (percent === null) return null;
	const graph = tabletGraph(tablet);
	if (graph.kind === "full" && graph.pastEdge) {
		return { value: t("public.setup.past_edge"), unit: "" };
	}
	return { value: percent.toFixed(1), unit: "%" };
}

export function speedTile(tablet: Tablet, monitor: Monitor, t: Translate) {
	const speed = pixelsPerMm(tablet, monitor);
	if (!speed) return null;
	if (speed.same) {
		return { value: speed.across.toFixed(1), caption: t("public.setup.speed_caption") };
	}
	return {
		value: `${speed.across.toFixed(1)} · ${speed.down.toFixed(1)}`,
		caption: t("public.setup.speed_caption_split")
	};
}

export function shapeTile(tablet: Tablet, monitor: Monitor, t: Translate) {
	const shapes = shapeVsScreen(tablet, monitor);
	if (!shapes) return null;
	let caption = t("public.setup.shape_same");
	if (!shapes.same) {
		caption = t("public.setup.shape_screen", { ratio: ratioText(shapes.screen) });
	}
	return { value: ratioText(shapes.area), caption };
}
