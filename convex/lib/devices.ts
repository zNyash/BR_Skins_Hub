import type { DeviceType } from "../validators";

export type DeviceInput = {
	name: string;
	type: DeviceType;
	full_w?: number;
	full_h?: number;
	image_url?: string;
};

export type DeviceLike = { _id: string; name: string; type: DeviceType; otd_path?: string };

type RuleError = { status: 400 | 409; key: string; params?: Record<string, string> };

const DUPLICATE_KEY = {
	tablet: "errors.device.duplicate_tablet",
	keyboard: "errors.device.duplicate_keyboard",
	mouse: "errors.device.duplicate_mouse",
	monitor: "errors.device.duplicate_monitor"
} as const satisfies Record<DeviceType, string>;

export function nameKey(name: string): string {
	return name.trim().replace(/\s+/g, " ").toLowerCase();
}

export function cleanDevice(input: DeviceInput): DeviceInput {
	const { full_w, full_h, ...rest } = input;
	const device = { ...rest, name: input.name.trim() };
	return input.type === "tablet" ? { ...device, full_w, full_h } : device;
}

const notPositive = (n: number | undefined) => n !== undefined && !(n > 0);

// The name is only checked when it or the type changes, so imported duplicates never block a
// photo-only save.
export function deviceEditError(
	next: DeviceInput,
	current: DeviceLike | null,
	all: DeviceLike[]
): RuleError | null {
	if (next.name.trim() === "") return { status: 400, key: "errors.device.name_required" };
	if (notPositive(next.full_w)) return { status: 400, key: "errors.device.width_positive" };
	if (notPositive(next.full_h)) return { status: 400, key: "errors.device.height_positive" };

	if (current?.otd_path && next.type !== current.type) {
		return { status: 409, key: "errors.device.imported_type" };
	}

	const key = nameKey(next.name);
	const renamed = !current || nameKey(current.name) !== key || current.type !== next.type;
	if (!renamed) return null;

	const twin = all.find(
		(d) => d._id !== current?._id && d.type === next.type && nameKey(d.name) === key
	);
	if (twin) return { status: 409, key: DUPLICATE_KEY[next.type], params: { name: twin.name } };
	return null;
}

export function deleteError(device: DeviceLike): RuleError | null {
	if (!device.otd_path) return null;
	return { status: 409, key: "errors.device.imported_delete" };
}

export function relinkNeeded(next: DeviceInput, current: DeviceLike | null): boolean {
	if (!current) return true;
	return nameKey(next.name) !== nameKey(current.name) || next.type !== current.type;
}
