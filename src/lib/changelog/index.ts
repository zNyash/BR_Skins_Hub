import { formatDate, type Locale } from "$lib/i18n/core";
import type { ChangelogUpdate, DatedUpdate } from "./types";

const updateFiles = import.meta.glob<ChangelogUpdate>("./updates/*.ts", {
	import: "default",
	eager: true
});

export const updates: DatedUpdate[] = Object.entries(updateFiles)
	.map(([path, update]) => ({
		...update,
		date: path.slice("./updates/".length, -".ts".length)
	}))
	.sort((a, b) => b.date.localeCompare(a.date));

const newestUpdate = updates[0];
if (!newestUpdate) {
	throw new Error("The changelog must have at least one update.");
}

export const newestUpdateDate = newestUpdate.date;

export function formatUpdateDate(date: string, locale: Locale): string {
	return formatDate(Date.parse(`${date}T00:00:00Z`), locale, {
		dateStyle: "long",
		timeZone: "UTC"
	});
}
