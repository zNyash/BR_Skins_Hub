import type { ObjectType } from "convex/values";
import type { DatabaseWriter } from "../_generated/server";
import { skinFields } from "../validators";
import { directDriveLink } from "./links";
import { alignHashes } from "./previews";

/** Creates a skin the way `skins.upsert` does: Drive link made direct, hashes aligned to the images. */
export async function insertSkin(db: DatabaseWriter, fields: ObjectType<typeof skinFields>) {
	const withLink = { ...fields, download_url: directDriveLink(fields.download_url) };
	const preview_hashes = alignHashes(withLink.preview_images, fields);
	return await db.insert("skins", { ...withLink, preview_hashes, updated_at: Date.now() });
}
