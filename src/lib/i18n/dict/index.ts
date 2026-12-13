import type { Entry } from "../core";
import enCommon from "./en/common";
import ptCommon from "./pt/common";
import enPublic from "./en/public";
import ptPublic from "./pt/public";
import enProfile from "./en/profile";
import ptProfile from "./pt/profile";

// One import line per area, then add it to the two spreads below.
export const en = { ...enCommon, ...enPublic, ...enProfile } satisfies Record<string, Entry>;

export type Key = keyof typeof en;
export type PluralBase<K> = K extends `${infer B}.one` ? B : never;
export type TKey = Key | PluralBase<Key>;

export const pt: Partial<Record<Key, string>> = { ...ptCommon, ...ptPublic, ...ptProfile };
