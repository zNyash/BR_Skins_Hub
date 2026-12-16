import adapter from "@sveltejs/adapter-vercel";
import { IMAGE_HOSTS, IMAGE_WIDTHS } from "./src/lib/image-hosts.js";

/** @type {import('@sveltejs/kit').Config} */
const config = {
	compilerOptions: {
		// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
		runes: ({ filename }) => (filename.split(/[/\\]/).includes("node_modules") ? undefined : true)
	},
	kit: {
		// Vercel runs the server functions on Bun (without `runtime` the adapter picks Node).
		adapter: adapter({
			runtime: "experimental_bun1.x",
			// Vercel's image optimizer, used by $lib/images. WebP only: each extra format doubles
			// what counts toward the monthly limit. A URL never changes its image, so cache 31 days.
			images: {
				sizes: IMAGE_WIDTHS,
				domains: IMAGE_HOSTS,
				formats: ["image/webp"],
				minimumCacheTTL: 31 * 24 * 60 * 60
			}
		}),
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
