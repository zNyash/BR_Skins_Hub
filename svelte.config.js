import adapter from "@sveltejs/adapter-vercel";

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
		runes: ({ filename }) => (filename.split(/[/\\]/).includes("node_modules") ? undefined : true)
	},
	kit: {
		// Vercel runs the server functions on Bun (without `runtime` the adapter picks Node).
		adapter: adapter({ runtime: "experimental_bun1.x" }),
		// The UI library (packages/ui) is source code too: type-check it with the app.
		typescript: {
			config: (config) => {
				config.include.push("../packages/**/*.ts", "../packages/**/*.svelte");
			}
		},
		// Checks every 5 minutes for a new deploy; the root layout then offers a refresh.
		version: { pollInterval: 5 * 60 * 1000 },
		alias: {
			$convex: "./convex",
			$comp: "./src/lib/components"
		}
	}
};

export default config;
