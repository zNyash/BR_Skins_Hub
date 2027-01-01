import { page } from "$app/state";
import type { TKey } from "./dict";
import { formatNumber, translate, type Locale } from "./core";

export function locale(): Locale {
	return page.data.locale;
}

export function t(key: TKey, params?: Record<string, string | number>): string {
	return translate(page.data.dict, page.data.locale, key, params);
}

export function fmtNumber(n: number): string {
	return formatNumber(n, page.data.locale);
}
