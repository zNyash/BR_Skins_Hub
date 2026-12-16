// Pure helpers for shrinking a .osk before upload. The heavy lifting (PNG codecs) runs in
// osk-optimize.worker.ts; everything here is plain logic so it can be tested in node.
type Rgba = { data: Uint8ClampedArray<ArrayBuffer>; width: number; height: number };

const JUNK_FILES = new Set([".ds_store", "thumbs.db", "desktop.ini"]);

export function isJunk(path: string): boolean {
	const parts = path.split("/");
	if (parts.some((part) => part === "__MACOSX")) return true;
	return JUNK_FILES.has(parts.at(-1)!.toLowerCase());
}

export function sdPathFor(path: string): string | null {
	const match = /^(.*)@2x(\.png)$/i.exec(path);
	return match ? match[1] + match[2] : null;
}

/**
 * For each HD png without an SD twin, the pair to generate. osu! matches file names
 * case-insensitively, so `Cursor.png` counts as the SD of `cursor@2x.png`.
 */
export function missingSdFiles(paths: string[]): { hd: string; sd: string }[] {
	const existing = new Set(paths.map((path) => path.toLowerCase()));
	return paths.flatMap((hd) => {
		const sd = sdPathFor(hd);
		return sd && !existing.has(sd.toLowerCase()) ? [{ hd, sd }] : [];
	});
}

/**
 * Halves an RGBA image by averaging each 2×2 block. Colors are weighted by alpha, so the
 * (invisible) color of transparent pixels doesn't bleed into the edges of the sprite.
 * Odd sizes round up; the last row/column then averages fewer pixels.
 */
export function downscaleHalf({ data, width, height }: Rgba): Rgba {
	const outW = Math.ceil(width / 2);
	const outH = Math.ceil(height / 2);
	const out = new Uint8ClampedArray(outW * outH * 4);

	for (let oy = 0; oy < outH; oy++) {
		for (let ox = 0; ox < outW; ox++) {
			let [r, g, b, a, count] = [0, 0, 0, 0, 0];
			for (let y = oy * 2; y < Math.min(oy * 2 + 2, height); y++) {
				for (let x = ox * 2; x < Math.min(ox * 2 + 2, width); x++) {
					const i = (y * width + x) * 4;
					const alpha = data[i + 3];
					r += data[i] * alpha;
					g += data[i + 1] * alpha;
					b += data[i + 2] * alpha;
					a += alpha;
					count++;
				}
			}
			const o = (oy * outW + ox) * 4;
			if (a > 0) {
				out[o] = Math.round(r / a);
				out[o + 1] = Math.round(g / a);
				out[o + 2] = Math.round(b / a);
			}
			out[o + 3] = Math.round(a / count);
		}
	}

	return { data: out, width: outW, height: outH };
}

/**
 * Whether a PNG is stored as grayscale (color type 0 or 4). oxipng picks these formats for
 * gray or fully transparent images, but osu! draws some of them wrong: a transparent RGB image
 * saved as 1-bit grayscale showed up as a striped square. So we never keep them.
 */
export function isGrayscalePng(png: Uint8Array): boolean {
	// Color type is byte 25: 8 signature bytes, then IHDR's length, type, width, height, bit depth.
	return png.length > 25 && (png[25] === 0 || png[25] === 4);
}

/**
 * How many PNG workers to start: one per core, capped because each holds its own codecs and
 * decoded images in memory, and never more than there are jobs.
 */
export function poolSize(cores: number | undefined, jobs: number): number {
	return Math.max(1, Math.min(cores || 2, 8, jobs));
}

/**
 * Runs `run` over `items` on `lanes` lanes at once, each lane taking the next item when it
 * finishes one. Results keep the items' order.
 */
export async function runPool<T, R>(
	items: T[],
	lanes: number,
	run: (item: T, lane: number) => Promise<R>
): Promise<R[]> {
	const results = new Array<R>(items.length);
	let next = 0;
	const lane = async (id: number) => {
		while (next < items.length) {
			const i = next++;
			results[i] = await run(items[i], id);
		}
	};
	await Promise.all(Array.from({ length: Math.min(lanes, items.length) }, (_, id) => lane(id)));
	return results;
}
