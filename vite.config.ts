import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vitest/config";
import { playwright } from "@vitest/browser-playwright";
import { sveltekit } from "@sveltejs/kit/vite";
import { bundledIcons } from "@brskins/ui/vite";

export default defineConfig({
	plugins: [tailwindcss(), bundledIcons(), sveltekit()],
	// resvg-wasm is imported with ?inline by the share-image renderer (src/lib/server/og/render.ts).
	assetsInclude: ["**/*.wasm"],
	// The .osk optimizer worker loads its PNG codecs (wasm) with dynamic imports.
	worker: { format: "es" },
	// Pre-bundling breaks how @jsquash finds its .wasm files.
	optimizeDeps: { exclude: ["@jsquash/oxipng", "@jsquash/png"] },
	test: {
		expect: { requireAssertions: true },
		// Leaves the rest of the machine usable while the suite runs.
		maxWorkers: 4,
		projects: [
			{
				extends: "./vite.config.ts",
				test: {
					name: "client",
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: "chromium", headless: true }]
					},
					include: [
						"src/**/*.svelte.{test,spec}.{js,ts}",
						"packages/**/*.svelte.{test,spec}.{js,ts}"
					],
					exclude: ["src/lib/server/**"]
				}
			},

			{
				extends: "./vite.config.ts",
				test: {
					name: "server",
					environment: "node",
					include: [
						"src/**/*.{test,spec}.{js,ts}",
						"convex/**/*.{test,spec}.{js,ts}",
						"packages/**/*.{test,spec}.{js,ts}"
					],
					exclude: [
						"src/**/*.svelte.{test,spec}.{js,ts}",
						"packages/**/*.svelte.{test,spec}.{js,ts}"
					]
				}
			}
		]
	}
});
