import type { TKey } from "$lib/i18n/dict";
import { english, type Translate } from "$lib/i18n/english";

export type OtdFilter = { path: string; settings: { property: string; value: string }[] };

export type OtdProfile = {
	tablet: string;
	/** The absolute-mode tablet area in mm; X/Y are its centre. Missing for relative-mode profiles. */
	area?: { area_w: number; area_h: number; center_x: number; center_y: number; rotation: number };
	filters: OtdFilter[];
};

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
	typeof value === "object" && value !== null && !Array.isArray(value);
const round = (n: number, digits: number) => Number(n.toFixed(digits));

function settingValue(value: unknown): string | null {
	if (value === null || value === undefined) return null;
	if (typeof value === "number") return String(round(value, 4));
	if (typeof value === "string" || typeof value === "boolean") return String(value);
	return JSON.stringify(value);
}

function readArea(profile: Json): OtdProfile["area"] {
	const absolute = profile.AbsoluteModeSettings;
	const area = isObject(absolute) ? absolute.Tablet : undefined;
	if (!isObject(area)) return undefined;
	const num = (key: string) => (typeof area[key] === "number" ? round(area[key], 2) : 0);
	return {
		area_w: num("Width"),
		area_h: num("Height"),
		center_x: num("X"),
		center_y: num("Y"),
		rotation: num("Rotation")
	};
}

function readFilters(profile: Json): OtdFilter[] {
	const filters = Array.isArray(profile.Filters) ? profile.Filters : [];
	return filters.filter(isObject).flatMap((filter) => {
		if (filter.Enable !== true || typeof filter.Path !== "string") return [];
		const settings = (Array.isArray(filter.Settings) ? filter.Settings : [])
			.filter(isObject)
			.flatMap((s) => {
				const value = settingValue(s.Value);
				return typeof s.Property === "string" && value !== null
					? [{ property: s.Property, value }]
					: [];
			});
		return [{ path: filter.Path, settings }];
	});
}

export function parseOtdSettings(text: string, t: Translate = english): OtdProfile[] {
	let root: unknown;
	try {
		root = JSON.parse(text);
	} catch {
		throw new Error(t("profile.import.not_otd"));
	}
	const profiles =
		isObject(root) && Array.isArray(root.Profiles) ? root.Profiles.filter(isObject) : [];
	if (profiles.length === 0) throw new Error(t("profile.import.not_otd"));

	return profiles.map((profile) => ({
		tablet:
			typeof profile.Tablet === "string" ? profile.Tablet : t("profile.import.unknown_tablet"),
		area: readArea(profile),
		filters: readFilters(profile)
	}));
}

export function humanize(name: string): string {
	const last = name.split(".").pop() ?? name;
	return last
		.replace(/_+/g, " ")
		.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
		.replace(/([A-Z]+)([A-Z][a-z])/g, "$1 $2")
		.replace(/\b[a-z]/g, (letter) => letter.toUpperCase())
		.trim();
}

export function otdSettingsHint(userAgent: string): { path: string; howTo: TKey } {
	if (/Windows/i.test(userAgent)) {
		return {
			path: "%localappdata%\\OpenTabletDriver\\settings.json",
			howTo: "profile.import.howto_windows"
		};
	}
	if (/Mac OS X|Macintosh/i.test(userAgent)) {
		return {
			path: "~/Library/Application Support/OpenTabletDriver/settings.json",
			howTo: "profile.import.howto_mac"
		};
	}
	return {
		path: "~/.config/OpenTabletDriver/settings.json",
		howTo: "profile.import.howto_linux"
	};
}
