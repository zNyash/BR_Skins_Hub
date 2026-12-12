// Neither renderer (Satori, resvg) can draw WebP, and the uploads host serves skin screenshots as
// WebP, so they're turned into PNG first. Same codecs as the .osk optimizer (jsquash).
import decode, { init as initDecode } from "@jsquash/webp/decode";
import encode, { init as initEncode } from "@jsquash/png/encode";
import webpWasm from "@jsquash/webp/codec/dec/webp_dec.wasm?inline";
import pngWasm from "@jsquash/png/codec/pkg/squoosh_png_bg.wasm?inline";

const decodeBase64 = (dataUrl: string) =>
	Buffer.from(dataUrl.slice(dataUrl.indexOf(",") + 1), "base64");

// The decoder hands back an ImageData, which servers don't have.
globalThis.ImageData ??= class {
	constructor(
		public data: Uint8ClampedArray,
		public width: number,
		public height: number
	) {}
} as unknown as typeof ImageData;

let ready: Promise<unknown> | null = null;

export async function webpToPng(bytes: Uint8Array): Promise<Uint8Array> {
	ready ??= Promise.all([
		initDecode({ wasmBinary: decodeBase64(webpWasm) }),
		initEncode(decodeBase64(pngWasm))
	]);
	await ready;
	const image = await decode(bytes.slice().buffer);
	return new Uint8Array(await encode(image));
}
