import { describe, expect, it } from "vitest";
import { unzipSync, zipSync } from "fflate";
import encodePng from "@jsquash/png/encode";
import decodePng from "@jsquash/png/decode";
import { optimizeOsk } from "./drive-upload";

// A sprite with soft shapes and a transparent border, saved without compression tricks, so
// oxipng has real work to do, like the PNGs artists export.
async function sprite(width: number, height: number, seed: number): Promise<Uint8Array> {
	const data = new Uint8ClampedArray(width * height * 4);
	for (let y = 0; y < height; y++) {
		for (let x = 0; x < width; x++) {
			const i = (y * width + x) * 4;
			const dx = x / width - 0.5;
			const dy = y / height - 0.5;
			const d = Math.sqrt(dx * dx + dy * dy);
			data[i] = (x * 255) / width;
			data[i + 1] = (y * 255) / height;
			data[i + 2] = (seed * 37 + ((x ^ y) & 31)) % 256;
			data[i + 3] = d < 0.45 ? 255 : d < 0.5 ? Math.round((0.5 - d) * 5100) : 0;
		}
	}
	return new Uint8Array(await encodePng(new ImageData(data, width, height)));
}

async function syntheticSkin(): Promise<File> {
	const files: Record<string, Uint8Array> = { "skin.ini": new TextEncoder().encode("[General]\n") };
	// HD only: the optimizer makes the SD.
	for (let i = 0; i < 24; i++) files[`hd-only-${i}@2x.png`] = await sprite(256, 256, i);
	// HD with its SD already there.
	for (let i = 0; i < 12; i++) {
		files[`pair-${i}@2x.png`] = await sprite(320, 200, i);
		files[`pair-${i}.png`] = await sprite(160, 100, i);
	}
	// A few big ones, like backgrounds and the playfield.
	for (let i = 0; i < 4; i++) files[`big-${i}.png`] = await sprite(1366, 768, i);
	files["__MACOSX/._big-0.png"] = new Uint8Array([1, 2, 3]);
	return new File([zipSync(files, { level: 0 })], "skin.osk");
}

describe("optimizeOsk", () => {
	it("adds missing SDs, drops junk and never grows a PNG", { timeout: 120_000 }, async () => {
		const input = await syntheticSkin();
		const before = unzipSync(new Uint8Array(await input.arrayBuffer()));

		const started = performance.now();
		const output = await optimizeOsk(input, () => {});
		console.info(`[bench] optimizeOsk: ${Math.round(performance.now() - started)} ms`);

		const after = unzipSync(new Uint8Array(await output.arrayBuffer()));
		expect(output).not.toBe(input);
		expect(Object.keys(after)).not.toContain("__MACOSX/._big-0.png");
		for (let i = 0; i < 24; i++) {
			const sd = await decodePng(after[`hd-only-${i}.png`].slice().buffer);
			expect([sd.width, sd.height]).toEqual([128, 128]);
		}
		for (const [path, bytes] of Object.entries(before)) {
			if (!path.endsWith(".png") || path.startsWith("__MACOSX")) continue;
			expect(after[path].length).toBeLessThanOrEqual(bytes.length);
		}
		expect(after["skin.ini"]).toEqual(before["skin.ini"]);
	});
});
