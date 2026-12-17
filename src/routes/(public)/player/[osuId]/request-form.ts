import {
	MAX_PENDING,
	REQUIRED_SLOTS,
	SLOTS,
	type RequestImages,
	type Slot
} from "$convex/lib/skinRequests";
import { toWebp } from "$lib/images/webp";

export type SlotFiles = Partial<Record<Slot, File>>;

export type RequestDraft = {
	name: string;
	download_url: string;
	slots: SlotFiles;
};

function isHttpUrl(text: string): boolean {
	try {
		const { protocol } = new URL(text.trim());
		return protocol === "http:" || protocol === "https:";
	} catch {
		return false;
	}
}

/** Whether the request can be sent, or the first thing stopping it. */
export function canSend(
	draft: RequestDraft,
	pending: number
): { ok: true } | { ok: false; reason: "name" | "link" | "slots" | "limit" } {
	if (pending >= MAX_PENDING) return { ok: false, reason: "limit" };
	if (!draft.name.trim()) return { ok: false, reason: "name" };
	if (!isHttpUrl(draft.download_url)) return { ok: false, reason: "link" };
	if (REQUIRED_SLOTS.some((slot) => !draft.slots[slot])) return { ok: false, reason: "slots" };
	return { ok: true };
}

/**
 * The slots with `file` converted into `slot`. Throws when the file isn't an image or can't be
 * converted; `slots` itself is never changed, so the other slots stay as they were.
 */
export async function fillSlot(
	slots: SlotFiles,
	slot: Slot,
	file: File,
	convert: (file: File) => Promise<File> = toWebp
): Promise<SlotFiles> {
	if (!file.type.startsWith("image/")) throw new Error("not an image");
	return { ...slots, [slot]: await convert(file) };
}

/** The filled slots' files in slot order, and how to put the uploaded URLs (same order) back. */
export function uploadOrder(slots: SlotFiles) {
	const filled = SLOTS.filter((slot) => slots[slot]);
	return {
		files: filled.map((slot) => slots[slot]!),
		images: (urls: string[]) =>
			Object.fromEntries(filled.map((slot, i) => [slot, urls[i]])) as RequestImages
	};
}
