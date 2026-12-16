// Read by svelte.config.js (Vercel's image settings) and $lib/images, so both agree on which
// images Vercel may resize. Plain JS because the config can't import TypeScript.

/** Hosts of skin images. Only these go through Vercel's optimizer, so nobody else can use it. */
export const IMAGE_HOSTS = [
	"4z8saciasg.ufs.sh",
	"7mc9fusyoy.ufs.sh",
	"framerusercontent.com",
	"nyashss.s-ul.eu"
];

/**
 * The widths Vercel makes. Each width of each image counts toward the monthly limit (5,000 on
 * Hobby), so keep this list short: 640 for a card, 1280 for a sharp screen or a big view.
 */
export const IMAGE_WIDTHS = [640, 1280, 1920];
