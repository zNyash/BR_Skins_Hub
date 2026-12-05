import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { join } from "node:path";
import type { IconifyJSON } from "@iconify/types";
import type { Plugin } from "vite";
import { findIconNames, pickIcons } from "./bundle";

const ID = "virtual:icons";
const RESOLVED = "\0" + ID;
const SETS = ["@iconify-json/lucide/icons.json", "@iconify-json/simple-icons/icons.json"];
const SOURCE = /\.(svelte|ts)$/;
const TEST = /\.test\.ts$/;

/** Serves `virtual:icons`: the icons the code in `src/` uses, scanned on every load. */
export function bundledIcons(srcDir = "src"): Plugin {
	const require = createRequire(import.meta.url);
	const sets: IconifyJSON[] = SETS.map((path) =>
		JSON.parse(readFileSync(require.resolve(path), "utf8"))
	);

	function build() {
		const names = new Set<string>();
		for (const file of readdirSync(srcDir, { recursive: true, encoding: "utf8" })) {
			if (!SOURCE.test(file) || TEST.test(file)) continue;
			for (const name of findIconNames(readFileSync(join(srcDir, file), "utf8"))) names.add(name);
		}
		return pickIcons(names, sets);
	}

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
