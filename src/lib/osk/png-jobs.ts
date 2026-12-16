// The PNG work for one image. Runs inside a pool worker (png.worker.ts), or in the optimizer
// worker itself when the browser can't start workers from a worker.
import optimisePng from "@jsquash/oxipng/optimise";
import decodePng from "@jsquash/png/decode";
import encodePng from "@jsquash/png/encode";
import { downscaleHalf, isGrayscalePng } from "./osk-optimize";

/** `shrink` recompresses a PNG; `sd` makes the half-size SD of an HD PNG. */
export type PngJob = { kind: "shrink" | "sd"; bytes: Uint8Array };

/** The new bytes, or null when the job gave nothing better (keep the original, or no SD). */
export async function runPngJob({ kind, bytes }: PngJob): Promise<Uint8Array | null> {
	try {
		if (kind === "shrink") {
			const out = new Uint8Array(await optimisePng(bytes.slice().buffer));
			return out.length < bytes.length && !isGrayscalePng(out) ? out : null;
		}
		const image = await decodePng(bytes.slice().buffer);
		const small = downscaleHalf(image);
		const pixels = new ImageData(small.data, small.width, small.height);
		const out = new Uint8Array(await optimisePng(pixels));
		return isGrayscalePng(out) ? new Uint8Array(await encodePng(pixels)) : out;
	} catch {
		return null;
	}
}
