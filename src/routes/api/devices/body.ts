import * as v from "valibot";
import { deviceColors, deviceType, httpUrl, positiveMm, trimmedString } from "$lib/server/schemas";

export const DeviceBody = v.object({
	name: trimmedString,
	type: deviceType,
	full_w: positiveMm,
	full_h: positiveMm,
	image_url: v.optional(httpUrl),
	colors: v.optional(deviceColors)
});
