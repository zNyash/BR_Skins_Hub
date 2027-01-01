import { describe, expect, it } from "vitest";
import { ACTIONS, AREAS } from "$convex/lib/activity";
import { mergeDictionary, translate, type Locale } from "$lib/i18n/core";
import type { Translate } from "$lib/i18n/english";
import { activitySegments, type ActivityLine } from "./activity-line";

const dicts = { en: mergeDictionary("en", []), pt: mergeDictionary("pt", []) };
const line = (fields: Partial<ActivityLine>) =>
	({ target_live: false, actor_name: "Ana", ...fields }) as ActivityLine;

function segments(fields: Partial<ActivityLine>, locale: Locale = "en") {
	const t: Translate = (key, params) => translate(dicts[locale], locale, key, params);
	return activitySegments(line(fields), t, locale);
}
const text = (fields: Partial<ActivityLine>, locale?: Locale) =>
	segments(fields, locale)
		.map((s) => s.text)
		.join("");

describe("activitySegments", () => {
	it("says who a declined request came from", () => {
		const declined = { area: "requests", action: "declined", target_name: "Rafis" } as const;
		expect(text({ ...declined, player_name: "Bruno" })).toBe(
			"declined the request Rafis from Bruno"
		);
		expect(text(declined)).toBe("declined the request Rafis from a deleted player");
	});

	it("links an item that still exists, and only names one that's gone", () => {
		const edited = {
			area: "skins",
			action: "edited",
			target_type: "skin",
			target_id: "s1",
			target_name: "Aristia",
			fields: ["name", "preview_images"]
		} as const;
		const item = (target_live: boolean) =>
			segments({ ...edited, fields: [...edited.fields], target_live }).find((s) => s.item);
		expect(item(true)).toEqual({ text: "Aristia", item: true, path: "/dashboard/skins/s1" });
		expect(item(false)).toEqual({ text: "Aristia", item: true });
		expect(text({ ...edited, fields: [...edited.fields] })).toBe(
			"edited the skin Aristia: name and images"
		);
	});

	it("names a tablet's size once", () => {
		const fields = ["full_w", "full_h"];
		expect(text({ area: "devices", action: "edited", target_name: "CTL-472", fields })).toBe(
			"edited the device CTL-472: size"
		);
	});

	it("counts setups, and words a whole model apart", () => {
		const ignored = { area: "setups", action: "ignored", target_name: "G PRO" } as const;
		expect(text({ ...ignored, count: 1 })).toBe("ignored 1 setup with G PRO");
		expect(text({ ...ignored, count: 5 })).toBe("ignored 5 setups with G PRO");
		expect(text(ignored)).toBe("ignored the model G PRO");
	});

	it("words a page deleted for good without its player's name", () => {
		expect(text({ area: "players", action: "purged", target_type: "player" })).toBe(
			"deleted a player's page for good"
		);
	});

	it("keeps a name that looks like a placeholder as it is", () => {
		expect(text({ area: "skins", action: "added", target_name: "{fields} $&" })).toBe(
			"added the skin {fields} $&"
		);
	});

	it("has a full sentence for every action, in both languages", () => {
		for (const locale of ["en", "pt"] as const) {
			for (const area of AREAS) {
				for (const action of ACTIONS[area]) {
					const sentence = text(
						{
							area,
							action,
							target_name: "ITEM",
							player_name: "PLAYER",
							count: 2,
							fields: ["name"],
							role: "admin"
						},
						locale
					);
					expect(sentence).toContain("ITEM");
					expect(sentence).not.toMatch(/dashboard\.|[{}]/);
				}
			}
		}
	});
});
