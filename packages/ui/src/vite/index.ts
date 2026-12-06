import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import type { IconifyJSON } from "@iconify/types";
import type { Plugin } from "vite";
import { findIconNames, pickIcons } from "./bundle.ts";

const ID = "virtual:icons";
const RESOLVED = "\0" + ID;
const SETS = ["@iconify-json/lucide/icons.json", "@iconify-json/simple-icons/icons.json"];
const SOURCE = /\.(svelte|ts)$/;
const TEST = /\.test\.ts$/;

/** Every icon name used in the `.svelte`/`.ts` files under `dirs` (tests skipped). */
export function collectIconNames(dirs: string[]): Set<string> {
	const names = new Set<string>();
	for (const dir of dirs) {
		for (const file of readdirSync(dir, { recursive: true, encoding: "utf8" })) {
			if (!SOURCE.test(file) || TEST.test(file)) continue;
			for (const name of findIconNames(readFileSync(join(dir, file), "utf8"))) names.add(name);
		}
	}
	return names;
}

/**
 * Serves `virtual:icons`: the icons the code uses, scanned on every load. Scans the app's
 * `appDirs` plus this library's own source, so icons used only inside the library are bundled too.
 */
export function bundledIcons(appDirs: string[] = ["src"]): Plugin {
	const require = createRequire(import.meta.url);
	const sets: IconifyJSON[] = SETS.map((path) =>
		JSON.parse(readFileSync(require.resolve(path), "utf8"))
	);
	const dirs = [...appDirs, fileURLToPath(new URL("..", import.meta.url))];

	const build = () => pickIcons(collectIconNames(dirs), sets);

	let lastKeys = "";

	return {
		name: "bundled-icons",
		resolveId: (id) => (id === ID ? RESOLVED : undefined),
		load(id) {
			if (id !== RESOLVED) return;
			const icons = build();
			lastKeys = Object.keys(icons).sort().join();
			return `export default ${JSON.stringify(icons)};`;
		},
		// In dev, a newly used icon name reloads the page with that icon bundled.
		handleHotUpdate({ file, server }) {
			if (!SOURCE.test(file) || !lastKeys) return;
			if (Object.keys(build()).sort().join() === lastKeys) return;
			const mod = server.moduleGraph.getModuleById(RESOLVED);
			if (mod) server.moduleGraph.invalidateModule(mod);
			server.ws.send({ type: "full-reload" });
		}
	};
}
