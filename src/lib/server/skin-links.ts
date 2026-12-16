import { api } from "$convex/_generated/api";
import { queryAsServer } from "$lib/server/convex";

/** Every skin's download link, deleted ones included, so a .osk still in use is never trashed. */
export const skinLinks = () => queryAsServer(api.skins.downloadLinks, {});
