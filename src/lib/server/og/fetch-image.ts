// Remote images (osu! avatars and banners, skin screenshots) are inlined before rendering, so a slow
// or broken host only costs its fallback, never the whole image.
export async function fetchImage(url: string, timeoutMs = 3000): Promise<string | null> {
	try {
		const res = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
		const type = res.headers.get("content-type")?.split(";")[0].trim() ?? "";
		// Drive download links answer with an HTML page; only real images count.
		if (!res.ok || !type.startsWith("image/")) return null;
		const bytes = Buffer.from(await res.arrayBuffer());
		return `data:${type};base64,${bytes.toString("base64")}`;
	} catch {
		return null;
	}
}
