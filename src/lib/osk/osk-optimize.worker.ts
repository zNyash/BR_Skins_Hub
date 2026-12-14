import { unzipSync, zipSync } from "fflate";
import optimisePng from "@jsquash/oxipng/optimise";
import decodePng from "@jsquash/png/decode";
import encodePng from "@jsquash/png/encode";
import { downscaleHalf, isGrayscalePng, isJunk, missingSdFiles } from "./osk-optimize";
import type { OskStatus } from "./drive-upload";
import type { TKey } from "$lib/i18n/dict";

export type OptimizeMessage =
	| { type: "status"; status: OskStatus }
	| { type: "done"; bytes: Uint8Array; sdAdded: number }
	| { type: "error"; message: string };

const post = (message: OptimizeMessage, transfer: Transferable[] = []) =>
	self.postMessage(message, { transfer });

// Labels are dictionary keys: the worker has no dictionary, the page translates them.
const status = (label: TKey, percent: number | null = null) =>
	post({ type: "status", status: { label, percent } });

const counted = (label: TKey, done: number, total: number) =>
	post({
		type: "status",
		status: { label, params: { done, total }, percent: Math.round((done / total) * 100) }
	});

async function shrinkPng(bytes: Uint8Array): Promise<Uint8Array> {
	try {
		const out = new Uint8Array(await optimisePng(bytes.slice().buffer));
		return out.length < bytes.length && !isGrayscalePng(out) ? out : bytes;
	} catch {
		return bytes;
	}
}

async function makeSd(hd: Uint8Array): Promise<Uint8Array | null> {
	try {
		const image = await decodePng(hd.slice().buffer);
		const small = downscaleHalf(image);
		const pixels = new ImageData(small.data, small.width, small.height);
		const out = new Uint8Array(await optimisePng(pixels));
		return isGrayscalePng(out) ? new Uint8Array(await encodePng(pixels)) : out;
	} catch {
		return null;
	}
}

self.onmessage = async (event: MessageEvent<File>) => {
	try {
		status("dashboard.upload.unzipping");
		const all = unzipSync(new Uint8Array(await event.data.arrayBuffer()));
		const files = new Map<string, Uint8Array>();
		for (const [path, bytes] of Object.entries(all)) {
			// Directory entries end with "/"; the file paths recreate the folders.
			if (!path.endsWith("/") && !isJunk(path)) files.set(path, bytes);
		}

		const pngs = [...files.keys()].filter((path) => /\.png$/i.test(path));
		const missing = missingSdFiles([...files.keys()]);

		// SDs first, from the untouched HD bytes.
		let sdAdded = 0;
		for (const [i, { hd, sd }] of missing.entries()) {
			counted("dashboard.upload.making_sd", i, missing.length);
			const bytes = await makeSd(files.get(hd)!);
			if (bytes) {
				files.set(sd, bytes);
				sdAdded++;
			}
		}
		for (const [i, path] of pngs.entries()) {
			counted("dashboard.upload.compressing", i, pngs.length);
			files.set(path, await shrinkPng(files.get(path)!));
		}

		status("dashboard.upload.packaging");
		// Max deflate for everything: even PNGs often shrink further, and it's never much bigger.
		const zipped = zipSync(Object.fromEntries(files), { level: 9 });
		post({ type: "done", bytes: zipped, sdAdded }, [zipped.buffer]);
	} catch (e) {
		post({ type: "error", message: (e as Error).message });
	}
};
