import type { ObjectType } from "convex/values";
import type { DatabaseWriter } from "../_generated/server";
import { skinFields } from "../validators";
import { fail } from "./functions";
import { alignHashes } from "./previews";
import { MAX_SOURCES, mergeExtras, mergeSources } from "./sources";

/** A skin needs at least one place to download it from. */
export function checkSourceCount(sources: unknown[]) {
	if (sources.length === 0 || sources.length > MAX_SOURCES) fail(400, "errors.skin.bad_sources");
}

/** Creates a skin the way `skins.upsert` does: Drive links made direct, hashes aligned to the images. */
export async function insertSkin(db: DatabaseWriter, fields: ObjectType<typeof skinFields>) {
	checkSourceCount(fields.sources);
	const preview_hashes = alignHashes(fields.preview_images, fields);
	return await db.insert("skins", {
		...fields,
		sources: mergeSources(fields.sources, []),
		extras: mergeExtras(fields.extras, undefined),
		preview_hashes,
		updated_at: Date.now()
	});
}
