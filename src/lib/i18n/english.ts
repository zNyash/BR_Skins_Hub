import type { TKey } from "./dict";
import { mergeDictionary, translate } from "./core";

export type Translate = (key: TKey, params?: Record<string, string | number>) => string;

const dict = mergeDictionary("en", []);

/** The repo English, for text that is always English (link embeds) and pure helpers' defaults. */
export const english: Translate = (key, params) => translate(dict, "en", key, params);
