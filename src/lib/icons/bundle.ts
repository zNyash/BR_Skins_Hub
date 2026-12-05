import type { IconifyJSON } from "@iconify/types";

/**
 * Build-time half of `<Icon>`: finds the icon names the code uses and copies just those icons out
 * of the Iconify sets, so they ship inside the app instead of being fetched from api.iconify.design
 * after the page loads. The Vite plugin in `vite.config.ts` runs this; the browser never sees the
 * full sets.
 */

export type IconData = { body: string; width: number; height: number };

// Any quoted kebab-case string, optionally with a set prefix: "download", "simple-icons:x".
const QUOTED_NAME = /["'`]((?:[a-z0-9]+(?:-[a-z0-9]+)*:)?[a-z0-9]+(?:-[a-z0-9]+)*)["'`]/g;

/**
 * Every quoted string in `source` that could be an icon name. Names are often picked at runtime
 * (`name={copied ? "check" : "copy"}`, `DEVICE_ICONS[type]`), so this looks at every string literal,
 * not only `name="…"` attributes; strings that aren't icons are dropped by `pickIcons`.
 */
export function findIconNames(source: string): Set<string> {
	return new Set(Array.from(source.matchAll(QUOTED_NAME), (m) => m[1]));
}

/**
 * The icons that `names` refer to, keyed by full name ("lucide:download"). Bare names belong to
 * `defaultPrefix`, like `<Icon name="download">` does. Aliases resolve to their parent's drawing.
 */
export function pickIcons(
	names: Iterable<string>,
	sets: IconifyJSON[],
	defaultPrefix = "lucide"
): Record<string, IconData> {
	const byPrefix = new Map(sets.map((set) => [set.prefix, set]));
	const picked: Record<string, IconData> = {};

	for (const raw of names) {
		const [prefix, name] = raw.includes(":") ? raw.split(":") : [defaultPrefix, raw];
		const set = byPrefix.get(prefix);
		if (!set) continue;

		let key: string | undefined = name;
		const seen = new Set<string>();
		while (key && !set.icons[key] && !seen.has(key)) {
			seen.add(key);
			key = set.aliases?.[key]?.parent;
		}
		const icon = key ? set.icons[key] : undefined;
		if (!icon) continue;

		picked[`${prefix}:${name}`] = {
			body: icon.body,
			width: icon.width ?? set.width ?? 16,
			height: icon.height ?? set.height ?? 16
		};
	}
	return picked;
}
