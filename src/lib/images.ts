// Smaller skin images through Vercel's image optimizer: it resizes an image to a set width and
// converts it to WebP on first request, then serves it from its cache. Only on Vercel: the dev
// server has no optimizer, so there the original is used.
import { IMAGE_HOSTS, IMAGE_WIDTHS } from "./image-hosts.js";

const QUALITY = 75;

function canOptimize(url: string): boolean {
	try {
		const { protocol, hostname } = new URL(url);
		return protocol === "https:" && IMAGE_HOSTS.includes(hostname);
	} catch {
		return false;
	}
}

/** The image at one of IMAGE_WIDTHS, or the original when it can't be resized. */
export function optimizedSrc(url: string, width: number, enabled: boolean): string {
	if (!enabled || !canOptimize(url)) return url;
	return `/_vercel/image?url=${encodeURIComponent(url)}&w=${width}&q=${QUALITY}`;
}

/** Every width, for an img srcset, or undefined when the image can't be resized. */
export function optimizedSrcset(url: string, enabled: boolean): string | undefined {
	if (!enabled || !canOptimize(url)) return undefined;
	return IMAGE_WIDTHS.map((width) => `${optimizedSrc(url, width, true)} ${width}w`).join(", ");
}
