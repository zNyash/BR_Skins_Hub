import { invalidate } from "$app/navigation";
import { request } from "$lib/api";
import type { Locale } from "$lib/i18n/core";

// Each change reloads the page's rows and the site's dictionary, so the fix shows right away.
const reload = () => Promise.all([invalidate("app:translations"), invalidate("app:locale")]);

const keyPath = (key: string) => `/api/translations/${encodeURIComponent(key)}`;

export async function saveFix(key: string, locale: Locale, text: string) {
	await request("/api/translations", { method: "PUT", body: { key, locale, text } });
	await reload();
}

export async function resetFix(key: string, locale: Locale) {
	await request(keyPath(key), { method: "DELETE", body: { locale } });
	await reload();
}

export async function restoreFix(key: string, locale: Locale, index: number) {
	await request(`${keyPath(key)}/restore`, { method: "POST", body: { locale, index } });
	await reload();
}
