// Tiny placeholders for skin images: a ThumbHash (about 25 bytes) is saved with each image when
// it's uploaded, and turned into a blurry picture right in the page, so a card shows something
// on its very first render instead of an empty box.
import { zlibSync } from "fflate";
import { rgbaToThumbHash, thumbHashToApproximateAspectRatio, thumbHashToRGBA } from "thumbhash";

const toBase64 = (bytes: Uint8Array) => btoa(String.fromCharCode(...bytes));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

/** The ThumbHash of an image's pixels, as base64. ThumbHash wants at most 100×100. */
export function hashFromRgba(width: number, height: number, rgba: Uint8Array): string {
	return toBase64(rgbaToThumbHash(width, height, rgba));
}

/**
 * The image's ThumbHash, or null when the browser can't read it. Browser only: it decodes
 * the image natively, so any format the browser shows works.
 */
export async function hashImage(blob: Blob): Promise<string | null> {
	try {
		const bitmap = await createImageBitmap(blob);
		const scale = Math.min(1, 100 / Math.max(bitmap.width, bitmap.height));
		const width = Math.max(1, Math.round(bitmap.width * scale));
		const height = Math.max(1, Math.round(bitmap.height * scale));
		const canvas = new OffscreenCanvas(width, height);
		const context = canvas.getContext("2d")!;
		context.drawImage(bitmap, 0, 0, width, height);
		bitmap.close();
		const { data } = context.getImageData(0, 0, width, height);
		return hashFromRgba(width, height, new Uint8Array(data.buffer));
	} catch {
		return null;
	}
}

// ----- A small PNG encoder -----
// thumbhash's own thumbHashToDataURL stores the pixels uncompressed (about 3.3 KB per image);
// this one deflates them and drops alpha when opaque, to under 1 KB. That adds up with 24 cards
// in a page's HTML.

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
	let c = n;
	for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
	return c >>> 0;
});

function crc32(bytes: Uint8Array): number {
	let c = 0xffffffff;
	for (const byte of bytes) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
	return (c ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Uint8Array): Uint8Array {
	const out = new Uint8Array(12 + data.length);
	const view = new DataView(out.buffer);
	view.setUint32(0, data.length);
	out.set(new TextEncoder().encode(type), 4);
	out.set(data, 8);
	view.setUint32(8 + data.length, crc32(out.subarray(4, 8 + data.length)));
	return out;
}

/**
 * An RGBA image as PNG bytes. Opaque images drop the alpha channel, and every row uses the "sub"
 * filter (each byte minus the one a pixel to its left), which shrinks smooth gradients a lot.
 */
export function encodePng(width: number, height: number, rgba: Uint8Array): Uint8Array {
	const opaque = rgba.every((value, i) => i % 4 !== 3 || value === 255);
	const channels = opaque ? 3 : 4;
	const header = new Uint8Array(13);
	const view = new DataView(header.buffer);
	view.setUint32(0, width);
	view.setUint32(4, height);
	header.set([8, opaque ? 2 : 6, 0, 0, 0], 8); // 8 bits per channel, RGB or RGBA, no interlace
	const stride = width * channels + 1;
	const rows = new Uint8Array(height * stride);
	for (let y = 0; y < height; y++) {
		rows[y * stride] = 1;
		for (let x = 0; x < width; x++) {
			for (let c = 0; c < channels; c++) {
				const here = rgba[(y * width + x) * 4 + c];
				const left = x > 0 ? rgba[(y * width + x - 1) * 4 + c] : 0;
				rows[y * stride + 1 + x * channels + c] = (here - left) & 0xff;
			}
		}
	}
	const parts = [
		new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
		chunk("IHDR", header),
		chunk("IDAT", zlibSync(rows, { level: 9 })),
		chunk("IEND", new Uint8Array())
	];
	const png = new Uint8Array(parts.reduce((sum, part) => sum + part.length, 0));
	let offset = 0;
	for (const part of parts) {
		png.set(part, offset);
		offset += part.length;
	}
	return png;
}

/** The blurry picture for a ThumbHash, as a data URL, or undefined for no or a broken hash. */
export function placeholderUrl(hash: string | undefined): string | undefined {
	if (!hash) return undefined;
	try {
		const { w, h, rgba } = thumbHashToRGBA(fromBase64(hash));
		return `data:image/png;base64,${toBase64(encodePng(w, h, rgba))}`;
	} catch {
		return undefined;
	}
}

/** The image's width over its height, from its ThumbHash, so its box has the right shape before
 * it loads. 16:9 (a screenshot) for no or a broken hash. */
export function aspectRatio(hash: string | undefined): number {
	if (!hash) return 16 / 9;
	try {
		const ratio = thumbHashToApproximateAspectRatio(fromBase64(hash));
		return Number.isFinite(ratio) && ratio > 0 ? ratio : 16 / 9;
	} catch {
		return 16 / 9;
	}
}
