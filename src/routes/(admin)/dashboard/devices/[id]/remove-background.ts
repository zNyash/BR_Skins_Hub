export type Pixels = { data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number };
export type CleanOptions = { tol?: number; pad?: number; smooth?: number };
export type Crop = { x: number; y: number; width: number; height: number };

export const DEFAULT_TOL = 12;
export const DEFAULT_PAD = 25;
export const DEFAULT_SMOOTH = 40;

/**
 * Makes the white background transparent and finds the crop around the object.
 * Only light pixels connected to the image border count as background, so white details
 * inside the object stay opaque.
 */
export function removeWhiteBackground(
	{ data: input, width: w, height: h }: Pixels,
	{ tol = DEFAULT_TOL, pad = DEFAULT_PAD, smooth = DEFAULT_SMOOTH }: CleanOptions = {}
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

	// Background within 2px of the object gets alpha from its darkness, so the edge doesn't stair-step.
	const object = new Uint8Array(n);
	for (let i = 0; i < n; i++) object[i] = background[i] ? 0 : 1;
	const near = dilate(dilate(object, w, h), w, h);

	let xMin = w;
	let yMin = h;
	let xMax = -1;
	let yMax = -1;
	for (let i = 0; i < n; i++) {
		const a = i * 4 + 3;
		// Never more opaque than the input, so transparent PNGs keep their soft edges and shadows.
		if (!background[i]) {
			const x = i % w;
			const y = (i / w) | 0;
			if (x < xMin) xMin = x;
			if (x > xMax) xMax = x;
			if (y < yMin) yMin = y;
			if (y > yMax) yMax = y;
		} else if (near[i]) {
			data[a] = Math.min(data[a], Math.floor((darkness[i] * 255) / smooth));
		} else {
			data[a] = 0;
		}
	}
	if (xMax < 0) throw new Error("The image looks all white");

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
	throw new Error("The cleaned image is over 8MB even compressed");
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
		throw new Error("Couldn't read that image");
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
