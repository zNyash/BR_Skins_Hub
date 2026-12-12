/**
 * The About description is stored as raw markup (markdown + osu! BBCode once rendering lands),
 * so it gets osu!'s own userpage limit: 60,000 characters of raw text, tags included.
 */
export const DESCRIPTION_MAX = 60_000;

/** The short bio beside the avatar, counted after trimming. */
export const BIO_MAX = 200;
