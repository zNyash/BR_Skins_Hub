/** A link from the description, as typed (trimmed), when it is a well-formed http(s) URL; else null. */
export function safeHttpUrl(raw: string): string | null {
	const url = raw.trim();
	if (!/^https?:\/\/[^\s"'<>\\]+$/i.test(url)) return null;
	try {
		const parsed = new URL(url);
		return parsed.protocol === "http:" || parsed.protocol === "https:" ? url : null;
	} catch {
		return null;
	}
}
