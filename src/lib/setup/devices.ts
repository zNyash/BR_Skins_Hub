import type { DeviceType } from "$convex/validators";
import type { TKey } from "$lib/i18n/dict";

/** Dictionary keys: one device, the plural on its own, and "{count} devices". */
export const DEVICE_LABELS: Record<DeviceType, { one: TKey; many: TKey; count: TKey }> = {
	tablet: {
		one: "profile.device.tablet",
		many: "profile.device.tablets",
		count: "profile.device.tablet_count"
	},
	keyboard: {
		one: "profile.device.keyboard",
		many: "profile.device.keyboards",
		count: "profile.device.keyboard_count"
	},
	mouse: {
		one: "profile.device.mouse",
		many: "profile.device.mice",
		count: "profile.device.mouse_count"
	},
	monitor: {
		one: "profile.device.monitor",
		many: "profile.device.monitors",
		count: "profile.device.monitor_count"
	}
};

export const DEVICE_ICONS: Record<DeviceType, string> = {
	tablet: "tablet",
	keyboard: "keyboard",
	mouse: "mouse",
	monitor: "monitor"
};
