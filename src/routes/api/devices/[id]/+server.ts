import { api } from "$convex/_generated/api";
import { deviceImages } from "$convex/lib/devices";
import { requirePermission } from "$lib/server/auth";
import { convex, mutateAsServer } from "$lib/server/convex";
import { deleteUploadThingImages } from "$lib/server/uploadthing";
import { parseBody } from "$lib/server/validation";
import { DeviceBody } from "../body";
import type { RequestHandler } from "./$types";

export const PATCH: RequestHandler = async (event) => {
	const admin = requirePermission(event, "content.edit");
	const body = await parseBody(event.request, DeviceBody);

	const devices = await convex.query(api.devices.list, {});
	const before = devices.find((d) => d._id === event.params.id);
	await mutateAsServer(api.devices.upsert, {
		...body,
		actor_osu_id: admin.osu_id,
		id: event.params.id
	});

	// Photos the save dropped: a removed or replaced image, a removed color.
	if (before) {
		const kept = new Set(deviceImages(body));
		const dropped = deviceImages(before).filter((url) => !kept.has(url));
		if (dropped.length) await deleteUploadThingImages(dropped);
	}
	return new Response(null, { status: 204 });
};

export const DELETE: RequestHandler = async (event) => {
	const admin = requirePermission(event, "content.delete");
	// A soft delete: the image stays until the Owner deletes it for good.
	await mutateAsServer(api.devices.remove, { actor_osu_id: admin.osu_id, id: event.params.id });
	return new Response(null, { status: 204 });
};
