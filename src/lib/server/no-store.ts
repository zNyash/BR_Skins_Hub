/** Staff data: the browser's own cache never keeps it, only our copy does (kept-copy.svelte.ts). */
export const NO_STORE = { headers: { "cache-control": "private, no-store" } };
