/** A file size the way download buttons show it: "840 KB", "12.4 MB". */
export function formatBytes(bytes: number): string {
	if (bytes < 1000 * 1000) return `${Math.max(1, Math.round(bytes / 1000))} KB`;
	const mb = bytes / 1000 / 1000;
	return `${mb < 100 ? mb.toFixed(1) : Math.round(mb)} MB`;
}
