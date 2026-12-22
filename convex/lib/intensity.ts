// Intensity (chroma_scale) multiplies how much color a page's layers and text get. 1 is the site
// default. The default theme's factor went from 0.0011 to 0.0005, so the old top (2) is now 4.4.
export const MAX_INTENSITY = 4.4;

/** The old factor over the new one: an intensity saved before the change, times this, looks the same. */
export const INTENSITY_RESCALE = 0.0011 / 0.0005;

export const clampIntensity = (value: number) => Math.min(MAX_INTENSITY, Math.max(0, value));
