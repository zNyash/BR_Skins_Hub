import type { TKey } from "$lib/i18n/dict";
import { english } from "$lib/i18n/english";

/** A failure the editor can show in the visitor's language; the message is the English. */
export class CleanError extends Error {
	constructor(readonly key: TKey) {
		super(english(key));
	}
}

export type Pixels = { data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number };
export type CleanOptions = { tol?: number; pad?: number; edge?: number; keepLargest?: boolean };
export type Crop = { x: number; y: number; width: number; height: number };

export const DEFAULT_TOL = 12;
export const DEFAULT_PAD = 25;
export const DEFAULT_EDGE = 3;

/**
 * Makes the white background transparent and finds the crop around the object.
 * Only light pixels connected to the image border count as background, so white details
 * inside the object stay opaque. Edge pixels are part object, part white: they get the
 * object's share as alpha and lose the white, so no light fringe shows on dark pages.
 */
export function removeWhiteBackground(
	{ data: input, width: w, height: h }: Pixels,
	{
		tol = DEFAULT_TOL,
		pad = DEFAULT_PAD,
		edge = DEFAULT_EDGE,
		keepLargest = true
	}: CleanOptions = {}
): { data: Uint8ClampedArray<ArrayBuffer>; crop: Crop } {
	const data = input.slice();
	const n = w * h;

	// The min channel, not the average, so saturated colours (pure red) count as object.
	const darkness = new Uint8Array(n);
	const light = new Uint8Array(n);
	for (let i = 0; i < n; i++) {
		const p = i * 4;
		darkness[i] = 255 - Math.min(data[p], data[p + 1], data[p + 2]);
		light[i] = darkness[i] <= tol || data[p + 3] === 0 ? 1 : 0;
	}

	// Flood fill from the border, 4-neighbourhood.
	const background = new Uint8Array(n);
	const queue = new Int32Array(n);
	let head = 0;
	let tail = 0;
	const visit = (i: number) => {
		if (light[i] && !background[i]) {
			background[i] = 1;
			queue[tail++] = i;
		}
	};
	for (let x = 0; x < w; x++) {
		visit(x);
		visit((h - 1) * w + x);
	}
	for (let y = 0; y < h; y++) {
		visit(y * w);
		visit(y * w + w - 1);
	}
	while (head < tail) {
		const i = queue[head++];
		const x = i % w;
		if (x > 0) visit(i - 1);
		if (x < w - 1) visit(i + 1);
		if (i >= w) visit(i - w);
		if (i < n - w) visit(i + w);
	}

	const object = new Uint8Array(n);
	for (let i = 0; i < n; i++) object[i] = background[i] ? 0 : 1;
	// A shadow under the product is usually its own island, apart from the object.
	if (keepLargest) keepLargestPart(object, w, h);
	const near = dilate(dilate(object, w, h), w, h);
	const depth = depthInside(object, w, h, edge + 1);

	// The darkness of the nearest object pixel past the edge band: what this pixel would be
	// without the white mixed in.
	const reference = (i: number) => {
		const x = i % w;
		const y = (i / w) | 0;
		const r = edge + 2;
		let best = Infinity;
		// No solid pixel nearby (a speck, a thin part): assume the object is black.
		let ref = 255;
		for (let dy = -r; dy <= r; dy++) {
			const ny = y + dy;
			if (ny < 0 || ny >= h) continue;
			for (let dx = -r; dx <= r; dx++) {
				const nx = x + dx;
				if (nx < 0 || nx >= w) continue;
				const j = ny * w + nx;
				const d = dx * dx + dy * dy;
				if (object[j] && depth[j] > edge && d < best) {
					best = d;
					ref = darkness[j];
				}
			}
		}
		return ref;
	};

	// observed = f·object + (1 − f)·white, so f = darkness / reference and object = 255 − (255 − observed) / f.
	const unmix = (i: number) => {
		const p = i * 4;
		const ref = reference(i);
		const f = ref === 0 ? 1 : Math.min(1, darkness[i] / ref);
		data[p + 3] = Math.min(data[p + 3], Math.round(f * 255));
		if (f === 0) return;
		for (let c = 0; c < 3; c++) data[p + c] = 255 - Math.round((255 - data[p + c]) / f);
	};

	let xMin = w;
	let yMin = h;
	let xMax = -1;
	let yMax = -1;
	for (let i = 0; i < n; i++) {
		// Never more opaque than the input, so transparent PNGs keep their soft edges and shadows.
		if (object[i]) {
			const x = i % w;
			const y = (i / w) | 0;
			if (x < xMin) xMin = x;
			if (x > xMax) xMax = x;
			if (y < yMin) yMin = y;
			if (y > yMax) yMax = y;
			if (depth[i] <= edge) unmix(i);
		} else if (near[i] && darkness[i] > 0) {
			unmix(i);
		} else {
			data[i * 4 + 3] = 0;
		}
	}
	if (xMax < 0) throw new CleanError("dashboard.devices.all_white");

	const x0 = Math.max(0, xMin - pad);
	const y0 = Math.max(0, yMin - pad);
	const x1 = Math.min(w, xMax + pad + 1);
	const y1 = Math.min(h, yMax + pad + 1);
	return { data, crop: { x: x0, y: y0, width: x1 - x0, height: y1 - y0 } };
}

function dilate(mask: Uint8Array, w: number, h: number) {
	const out = mask.slice();
	for (let i = 0; i < mask.length; i++) {
		if (mask[i]) continue;
		const x = i % w;
		const y = (i / w) | 0;
		if (
			(x > 0 && mask[i - 1]) ||
			(x < w - 1 && mask[i + 1]) ||
			(y > 0 && mask[i - w]) ||
			(y < h - 1 && mask[i + w])
		)
			out[i] = 1;
	}
	return out;
}

export const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
export type Encode = (type: "image/png" | "image/webp", quality?: number) => Promise<Blob>;

const WEBP_QUALITIES = [0.9, 0.8, 0.7, 0.6, 0.5];

/** PNG when it fits the upload limit, else lossy WebP (keeps alpha, unlike JPEG) at the first quality that fits. */
export async function encodeWithinLimit(encode: Encode, maxBytes = MAX_IMAGE_BYTES) {
	const png = await encode("image/png", undefined);
	if (png.size <= maxBytes) return png;
	for (const quality of WEBP_QUALITIES) {
		const webp = await encode("image/webp", quality);
		if (webp.size <= maxBytes) return webp;
	}
	throw new CleanError("dashboard.devices.too_big");
}

export function withExtension(name: string, ext: string) {
	return `${name.replace(/\.[^.]*$/, "")}.${ext}`;
}

/** Runs the cleanup on a picked file, in the browser: the cropped result as a PNG (or WebP if too big). */
export async function cleanImageFile(file: File, options?: CleanOptions): Promise<File> {
	let bitmap: ImageBitmap;
	try {
		bitmap = await createImageBitmap(file);
	} catch {
		throw new CleanError("dashboard.devices.unreadable");
	}
	const canvas = new OffscreenCanvas(bitmap.width, bitmap.height);
	const context = canvas.getContext("2d")!;
	context.drawImage(bitmap, 0, 0);
	bitmap.close();
	const pixels = context.getImageData(0, 0, canvas.width, canvas.height);

	const { data, crop } = removeWhiteBackground(pixels, options);
	const out = new OffscreenCanvas(crop.width, crop.height);
	out
		.getContext("2d")!
		.putImageData(new ImageData(data, pixels.width, pixels.height), -crop.x, -crop.y);

	const blob = await encodeWithinLimit((type, quality) => out.convertToBlob({ type, quality }));
	const ext = blob.type === "image/webp" ? "webp" : "png";
	return new File([blob], withExtension(file.name, ext), { type: blob.type });
}

/** Clears every object pixel outside the biggest 8-connected island. */
function keepLargestPart(mask: Uint8Array, w: number, h: number) {
	const label = new Int32Array(mask.length).fill(-1);
	const queue = new Int32Array(mask.length);
	let largest = -1;
	let largestSize = 0;
	let count = 0;
	for (let start = 0; start < mask.length; start++) {
		if (!mask[start] || label[start] >= 0) continue;
		const id = count++;
		let head = 0;
		let tail = 0;
		queue[tail++] = start;
		label[start] = id;
		while (head < tail) {
			const i = queue[head++];
			const x = i % w;
			const y = (i / w) | 0;
			for (let dy = -1; dy <= 1; dy++) {
				const ny = y + dy;
				if (ny < 0 || ny >= h) continue;
				for (let dx = -1; dx <= 1; dx++) {
					const nx = x + dx;
					if (nx < 0 || nx >= w) continue;
					const j = ny * w + nx;
					if (mask[j] && label[j] < 0) {
						label[j] = id;
						queue[tail++] = j;
					}
				}
			}
		}
		if (tail > largestSize) {
			largestSize = tail;
			largest = id;
		}
	}
	for (let i = 0; i < mask.length; i++) if (mask[i] && label[i] !== largest) mask[i] = 0;
}

/** Steps (4-neighbourhood) from each object pixel to the nearest non-object pixel, capped at `cap`. */
function depthInside(mask: Uint8Array, w: number, h: number, cap: number) {
	const n = mask.length;
	const depth = new Uint8Array(n);
	const queue = new Int32Array(n);
	let head = 0;
	let tail = 0;
	for (let i = 0; i < n; i++) {
		if (mask[i]) depth[i] = cap;
		else queue[tail++] = i;
	}
	while (head < tail) {
		const i = queue[head++];
		const next = depth[i] + 1;
		if (next >= cap) continue;
		const x = i % w;
		for (const j of [x > 0 ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) {
			if (j < 0 || j >= n || !mask[j] || depth[j] <= next) continue;
			depth[j] = next;
			queue[tail++] = j;
		}
	}
	return depth;
}
