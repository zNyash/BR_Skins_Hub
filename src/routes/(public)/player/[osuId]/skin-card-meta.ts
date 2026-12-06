// The profile header's view count, or null when there is nothing worth showing.
export function viewsLabel(views?: number): string | null {
	if (!views) return null;
	return `${views.toLocaleString("en-US")} profile ${views === 1 ? "view" : "views"}`;
}
