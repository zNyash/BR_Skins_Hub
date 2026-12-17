/**
 * Lets a Bun script import server code from src/lib (e.g. $lib/server/drive) outside SvelteKit:
 * `bun --preload ./scripts/kit-shim.ts scripts/<script>.ts`. Private env comes from process.env;
 * there is no request, so tRequest() falls back to English.
 */
import { plugin } from "bun";

const root = new URL("..", import.meta.url).pathname;

plugin({
	name: "sveltekit-shim",
	setup(build) {
		build.module("$env/dynamic/private", () => ({
			exports: { env: process.env },
			loader: "object"
		}));
		build.module("$app/server", () => ({
			exports: {
				getRequestEvent: () => {
					throw new Error("no request in a script");
				}
			},
			loader: "object"
		}));
		build.onResolve({ filter: /^\$(lib|convex)\// }, ({ path }) => {
			const [alias, ...rest] = path.slice(1).split("/");
			const base = alias === "lib" ? "src/lib" : "convex";
			const file = `${root}${base}/${rest.join("/")}`;
			return { path: Bun.resolveSync(file, root) };
		});
	}
});
