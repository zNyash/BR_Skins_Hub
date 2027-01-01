import type { Entry } from "../core";
import enCommon from "./en/common";
import ptCommon from "./pt/common";
import enPublic from "./en/public";
import ptPublic from "./pt/public";
import enProfile from "./en/profile";
import ptProfile from "./pt/profile";
import enTheme from "./en/theme";
import ptTheme from "./pt/theme";
import enErrors from "./en/errors";
import ptErrors from "./pt/errors";
import enTranslations from "./en/translations";
import ptTranslations from "./pt/translations";
import enDashboard from "./en/dashboard";
import ptDashboard from "./pt/dashboard";

// One import line per area, then add it here and to the Portuguese spread below.
const enAreas = {
	common: enCommon,
	public: enPublic,
	profile: enProfile,
	theme: enTheme,
	errors: enErrors,
	translations: enTranslations,
	dashboard: enDashboard
};

/** A dictionary file's name, the same under en/ and pt/. */
export type Area = keyof typeof enAreas;
export const AREAS = Object.keys(enAreas) as Area[];

export function areaOf(key: string): Area | undefined {
	return AREAS.find((area) => Object.hasOwn(enAreas[area], key));
}

export const en = {
	...enAreas.common,
	...enAreas.public,
	...enAreas.profile,
	...enAreas.theme,
	...enAreas.errors,
	...enAreas.translations,
	...enAreas.dashboard
} satisfies Record<string, Entry>;

export type Key = keyof typeof en;
export type PluralBase<K> = K extends `${infer B}.one` ? B : never;
export type TKey = Key | PluralBase<Key>;

export const pt: Partial<Record<Key, string>> = {
	...ptCommon,
	...ptPublic,
	...ptProfile,
	...ptTheme,
	...ptErrors,
	...ptTranslations,
	...ptDashboard
};
