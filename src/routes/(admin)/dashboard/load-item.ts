import { error } from "@sveltejs/kit";

type LoadEvent = { fetch: typeof globalThis.fetch; depends: (key: `${string}:${string}`) => void };

/**
 * The player or skin an editor opens, always fresh: the kept lists may be old, and a save built
 * from an old skin list could drop a skin someone else just added. Null when it's gone.
 */
export async function loadItem<T>({ fetch, depends }: LoadEvent, url: string): Promise<T | null> {
	depends("app:dashboard-item");
	const response = await fetch(url);
	// 403: the layout shows "no access" in the editor's place.
	if (response.status === 404 || response.status === 403) return null;
	if (!response.ok) error(response.status, await response.json());
	return await response.json();
}
