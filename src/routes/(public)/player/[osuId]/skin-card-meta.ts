// The profile header's view count, or null when there is nothing worth showing.
export function viewsLabel(views?: number): string | null {
	if (!views) return null;
	return `${views.toLocaleString("en-US")} profile ${views === 1 ? "view" : "views"}`;
}

// The profile skin card's detail line: "author · Mon YYYY" (last change, else when it was added).
export function skinMeta(skin: {
	author?: string;
	updated_at?: number;
	_creationTime: number;
}): string {
	const month = new Date(skin.updated_at ?? skin._creationTime).toLocaleDateString("en-US", {
		month: "short",
		year: "numeric"
	});
	return skin.author ? `${skin.author} · ${month}` : month;
}

export function othersTitle(names: readonly string[]): string {
	return `Also used by ${names.join(", ")}`;
}
