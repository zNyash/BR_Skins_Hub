/** Skin request rules shared by Convex and the app (plain TS, no server imports). */
export const SLOTS = [
	"gameplay_1",
	"gameplay_2",
	"song_select",
	"mods",
	"result_top",
	"result_bottom"
] as const;
export type Slot = (typeof SLOTS)[number];

export const REQUIRED_SLOTS: Slot[] = ["gameplay_1", "song_select"];
export const MAX_PENDING = 3;
export const MAX_REASON = 300;
/** Caps on what a player types: name and author, and the download link. */
export const MAX_TEXT = 100;
export const MAX_URL = 2048;

export type RequestImages = Partial<Record<Slot, string>> & {
	gameplay_1: string;
	song_select: string;
};

/** URLs of the kept slots, in slot order whatever order `keep` came in. */
export function previewOrder(images: RequestImages, keep: Slot[]): string[] {
	return SLOTS.filter((slot) => keep.includes(slot)).flatMap((slot) => images[slot] ?? []);
}

export function imageUrls(images: RequestImages): string[] {
	return SLOTS.flatMap((slot) => images[slot] ?? []);
}

export function normalizeSkinName(name: string): string {
	return name.toLowerCase().replace(/\s+/g, " ").trim();
}
