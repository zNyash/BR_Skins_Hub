import { COLOR_TYPES, nameKey } from "$convex/lib/devices";
import { english, type Translate } from "$lib/i18n/english";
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
	/** Mice and keyboards only. `key` keeps each row's editor while rows are added or removed. */
	colors: ColorDraft[];
};

export type ColorDraft = { key: string; name: string; image: ImageItem | null };

const urlItem = (url: string | undefined): ImageItem | null =>
	url ? { id: url, kind: "url", url } : null;

let nextKey = 0;
export const newColor = (): ColorDraft => ({ key: `c${nextKey++}`, name: "", image: null });

export const hasColors = (draft: { type: DeviceType }) => COLOR_TYPES.includes(draft.type);

export function snapshotFromDevice(d: Device): DeviceDraft {
	return {
		name: d.name,
		type: d.type,
		full_w: d.full_w?.toString() ?? "",
		full_h: d.full_h?.toString() ?? "",
		image: urlItem(d.image_url),
		colors: (d.colors ?? []).map((c) => ({
			...newColor(),
			name: c.name,
			image: urlItem(c.image_url)
		}))
	};
}

export function draftChanged(draft: DeviceDraft, base: DeviceDraft): boolean {
	const plain = ({ image, colors, ...rest }: DeviceDraft) =>
		JSON.stringify({
			...rest,
			image: image?.id,
			colors: colors.map((c) => [c.name, c.image?.id])
		});
	return plain(draft) !== plain(base);
}

// Plain decimals only: Number() would also take "0x10", "1e3" or "Infinity".
const DECIMAL = /^\d+(\.\d+)?$/;
const badSize = (s: string) => s.trim() !== "" && !(DECIMAL.test(s.trim()) && Number(s) > 0);

export function draftError(
	draft: DeviceDraft,
	imageBusy = false,
	t: Translate = english
): string | null {
	// Saving now would upload the uncleaned image and drop the cleaned one when it lands.
	if (imageBusy) return t("dashboard.devices.wait_for_image");
	if (draft.name.trim() === "") return t("dashboard.devices.needs_name");
	if (hasColors(draft)) {
		const names = draft.colors.map((c) => nameKey(c.name));
		if (names.includes("")) return t("errors.device.color_name_required");
		const twin = draft.colors.find((_, i) => names.indexOf(names[i]) !== i);
		if (twin) return t("errors.device.duplicate_color", { name: twin.name.trim() });
	}
	if (draft.type !== "tablet") return null;
	if (badSize(draft.full_w)) return t("dashboard.devices.bad_width");
	if (badSize(draft.full_h)) return t("dashboard.devices.bad_height");
	return null;
}

/**
 * The PATCH body: the whole device. A missing image_url removes the image; `colorUrls` are the
 * colors' photos, in order.
 */
export function deviceBody(
	draft: DeviceDraft,
	image_url: string | undefined,
	colorUrls: (string | undefined)[] = []
) {
	const size = (s: string) => (draft.type === "tablet" && s.trim() !== "" ? Number(s) : undefined);
	const colors = hasColors(draft)
		? draft.colors.map((c, i) => ({
				name: c.name.trim(),
				...(colorUrls[i] ? { image_url: colorUrls[i] } : {})
			}))
		: [];
	const body = {
		name: draft.name.trim(),
		type: draft.type,
		full_w: size(draft.full_w),
		full_h: size(draft.full_h),
		image_url,
		colors: colors.length ? colors : undefined
	};
	return Object.fromEntries(Object.entries(body).filter(([, v]) => v !== undefined)) as {
		name: string;
		type: DeviceType;
		full_w?: number;
		full_h?: number;
		image_url?: string;
		colors?: { name: string; image_url?: string }[];
	};
}
