import { formatDate, type Locale } from "$lib/i18n/core";
import type { Translate } from "$lib/i18n/english";

// The profile header's view count, or null when there is nothing worth showing.
export function viewsLabel(views: number | undefined, t: Translate): string | null {
	if (!views) return null;
	return t("public.profile.views", { count: views });
}

// The profile skin card's detail line: "author · Mon YYYY" (last change, else when it was added).
export function skinCardLine(
	skin: {
		author?: string;
		updated_at?: number;
		_creationTime: number;
	},
	locale: Locale
): string {
	const month = formatDate(skin.updated_at ?? skin._creationTime, locale, {
		month: "short",
		year: "numeric"
	});
	return skin.author ? `${skin.author} · ${month}` : month;
}

export function othersTitle(names: readonly string[], t: Translate): string {
	return t("public.profile.skin_also_used_by", { names: names.join(", ") });
}
