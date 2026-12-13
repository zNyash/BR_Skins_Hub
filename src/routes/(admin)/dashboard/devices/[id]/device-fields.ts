import type { DeviceType } from "$convex/validators";
import type { Device } from "$lib/types";
import type { ImageItem } from "../../skin-images";

/** Everything the device editor edits. Sizes are text so an empty field means "unset". */
export type DeviceDraft = {
	name: string;
	type: DeviceType;
	full_w: string;
	full_h: string;
	image: ImageItem | null;
};

export function snapshotFromDevice(d: Device): DeviceDraft {
	return {
		name: d.name,
		type: d.type,
		full_w: d.full_w?.toString() ?? "",
		full_h: d.full_h?.toString() ?? "",
		image: d.image_url ? { id: d.image_url, kind: "url", url: d.image_url } : null
	};
}

export function draftChanged(draft: DeviceDraft, base: DeviceDraft): boolean {
	const plain = ({ image, ...rest }: DeviceDraft) => JSON.stringify({ ...rest, image: image?.id });
	return plain(draft) !== plain(base);
}

// Plain decimals only: Number() would also take "0x10", "1e3" or "Infinity".
const DECIMAL = /^\d+(\.\d+)?$/;
const badSize = (s: string) => s.trim() !== "" && !(DECIMAL.test(s.trim()) && Number(s) > 0);

export function draftError(draft: DeviceDraft, imageBusy = false): string | null {
	// Saving now would upload the uncleaned image and drop the cleaned one when it lands.
	if (imageBusy) return "Wait for the background removal to finish.";
	if (draft.name.trim() === "") return "Give the device a name.";
	if (draft.type !== "tablet") return null;
	if (badSize(draft.full_w)) return "Width must be a positive number.";
	if (badSize(draft.full_h)) return "Height must be a positive number.";
	return null;
}

/** The PATCH body: the whole device. A missing image_url removes the image. */
export function deviceBody(draft: DeviceDraft, image_url: string | undefined) {
	const size = (s: string) => (draft.type === "tablet" && s.trim() !== "" ? Number(s) : undefined);
	const body = {
		name: draft.name.trim(),
		type: draft.type,
		full_w: size(draft.full_w),
		full_h: size(draft.full_h),
		image_url
	};
	return Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined)) as {
		name: string;
		type: DeviceType;
		full_w?: number;
		full_h?: number;
		image_url?: string;
	};
}
