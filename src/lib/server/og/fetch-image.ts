import { webpToPng } from "./webp";

// Remote images (osu! avatars and banners, skin screenshots) are inlined before rendering, so a slow
// or broken host only costs its fallback, never the whole image.

// The formats the renderer can draw, by their first bytes. The type comes from the bytes because
// hosts mislabel files (osu! serves PNG avatars as image/jpeg), and the renderer trusts the label.
const SIGNATURES: [type: string, bytes: number[]][] = [
	["image/png", [0x89, 0x50, 0x4e, 0x47]],
	["image/jpeg", [0xff, 0xd8, 0xff]],
	["image/gif", [0x47, 0x49, 0x46, 0x38]]
];

const isWebp = (bytes: Uint8Array) =>
	String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" &&
	String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP";

// Screenshots are a few MB at most; anything bigger isn't worth holding in memory (decoded, encoded
// and base64'd copies) for a share image.
const MAX_BYTES = 10e6;

function sniff(bytes: Uint8Array): string | null {
	const match = SIGNATURES.find(([, sig]) => sig.every((b, i) => bytes[i] === b));
	return match?.[0] ?? null;
}

export async function fetchImage(url: string, timeoutMs = 3000): Promise<string | null> {
	try {
		const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
		if (!res.ok || Number(res.headers.get("content-length")) > MAX_BYTES) return null;
		let bytes: Uint8Array = new Uint8Array(await res.arrayBuffer());
		if (isWebp(bytes)) bytes = await webpToPng(bytes);
		// Drive download links answer with an HTML page, and some formats can't be drawn: both fall back.
		const type = sniff(bytes);
		return type && `data:${type};base64,${Buffer.from(bytes).toString("base64")}`;
	} catch {
		return null;
	}
}
