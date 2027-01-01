import { AREAS, type Area } from "$convex/lib/activity";

/** What the Activity page is filtered by; a missing one means everyone or everything. */
export type ActivityFilters = { person?: number; area?: Area };

const isArea = (value: string | null): value is Area => AREAS.some((area) => area === value);

/** The filters in a URL. Values that make no sense are ignored, so an old link still opens. */
export function parseActivityFilters(params: URLSearchParams): ActivityFilters {
	const person = Number(params.get("person"));
	const area = params.get("area");
	return {
		...(Number.isSafeInteger(person) && person > 0 && { person }),
		...(isArea(area) && { area })
	};
}

/** The same filters as a query string, "?" included, or "" without any. */
export function activityQuery({ person, area }: ActivityFilters, cursor?: string): string {
	const params = new URLSearchParams();
	if (person !== undefined) params.set("person", String(person));
	if (area) params.set("area", area);
	if (cursor) params.set("cursor", cursor);
	const query = params.toString();
	return query && `?${query}`;
}
