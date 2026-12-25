import type { Look } from "./look";

/**
 * A profile's look carried onto the skin page opened from it (carriedLook in $lib/look). Client
 * only: a reload starts without it. undefined when nothing is carried.
 */
export const lookCarried = $state<{ value: Look | null | undefined }>({ value: undefined });
