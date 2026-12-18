import type { Look } from "./look";

/**
 * A look the owner is trying out in the editor but hasn't saved yet. The root layout shows it over
 * everything else; it's cleared after the save reloads the data, on failure, and on navigation.
 */
export const lookPreview = $state<{ value: Look | null }>({ value: null });
