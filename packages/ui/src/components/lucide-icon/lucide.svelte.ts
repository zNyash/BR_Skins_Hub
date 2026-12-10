// Every Lucide icon, for places where the icon is data (picked at runtime) and so can't be
// bundled by name like `<Icon>`. The set (~700 kB raw) loads on demand; pages can seed the icons
// they render so the first paint, server-rendered too, doesn't wait for it.

export type IconData = { body: string; width: number; height: number };
type IconSetJson = {
	width?: number;
	height?: number;
	icons: Record<string, { body: string; width?: number; height?: number }>;
	aliases?: Record<string, { parent: string }>;
};

const state = $state<{ icons: Record<string, IconData>; names: string[] }>({
	icons: {},
	names: []
});
let loading: Promise<void> | null = null;

async function readSet(): Promise<Record<string, IconData>> {
	const json = (await import("@iconify-json/lucide/icons.json")).default as IconSetJson;
	const width = json.width ?? 24;
	const height = json.height ?? 24;
	const icons: Record<string, IconData> = {};
	for (const [name, icon] of Object.entries(json.icons)) {
		icons[name] = { body: icon.body, width: icon.width ?? width, height: icon.height ?? height };
	}
	for (const [name, alias] of Object.entries(json.aliases ?? {})) {
		if (icons[alias.parent]) icons[name] = icons[alias.parent];
	}
	return icons;
}

export const lucide = {
	get icons() {
		return state.icons;
	},
	/** Every icon name, sorted; empty until `loadLucide()` finishes. */
	get names() {
		return state.names;
	}
};

/** Loads the whole set once. */
export function loadLucide(): Promise<void> {
	loading ??= readSet().then((icons) => {
		state.icons = icons;
		state.names = Object.keys(icons).sort();
	});
	return loading;
}

/** Adds icons a page already has (from `lucideIconData` in its load). */
export function seedLucide(icons: Record<string, IconData>) {
	for (const [name, data] of Object.entries(icons)) state.icons[name] ??= data;
}

/** The SVG data of some icons, for a server load to send along with the page. */
export async function lucideIconData(names: readonly string[]): Promise<Record<string, IconData>> {
	const icons = await readSet();
	return Object.fromEntries(names.filter((n) => icons[n]).map((n) => [n, icons[n]]));
}
