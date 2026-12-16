/**
 * One-time fill of the placeholder hashes for skin images saved before they existed (the editor
 * makes them for new uploads). Usage: bun scripts/backfill-preview-hashes.ts [--prod]
 *
 * Each image is downloaded here, then hashed in a headless Chromium (the same browser the tests
 * use), because the hash needs the image decoded and the browser reads every format. Running it
 * again only does the images still missing a hash.
 */
import { chromium } from "playwright";
import type { Doc } from "../convex/_generated/dataModel";

const flags = process.argv.slice(2).filter((arg) => arg === "--prod");

async function convex(fn: string, args: object = {}): Promise<unknown> {
	const proc = Bun.spawn(["bunx", "convex", "run", fn, JSON.stringify(args), ...flags], {
		stdout: "pipe",
		stderr: "inherit"
	});
	const out = await new Response(proc.stdout).text();
	if ((await proc.exited) !== 0) throw new Error(`convex run ${fn} failed`);
	return JSON.parse(out);
}

// The page gets hashImage from $lib/thumbhash, bundled for the browser through a small entry
// that puts it on window (an IIFE bundle drops unused exports).
const entry = new URL("../node_modules/.cache/backfill-entry.ts", import.meta.url).pathname;
const lib = new URL("../src/lib/thumbhash.ts", import.meta.url).pathname;
await Bun.write(
	entry,
	`import { hashImage } from "${lib}";\n(window as any).hashImage = hashImage;\n`
);
const build = await Bun.build({ entrypoints: [entry], format: "iife", target: "browser" });
if (!build.success) throw new AggregateError(build.logs, "Couldn't bundle $lib/thumbhash");
const bundle = await build.outputs[0].text();

const skins = (await convex("skins:list")) as Doc<"skins">[];
const todo = skins.filter((skin) => skin.preview_images.some((_, i) => !skin.preview_hashes?.[i]));
console.log(`${skins.length} skins, ${todo.length} need hashes`);
if (todo.length === 0) process.exit(0);

const browser = await chromium.launch();
const page = await browser.newPage();
await page.addScriptTag({ content: bundle });

async function hash(url: string): Promise<string> {
	try {
		const response = await fetch(url);
		if (!response.ok) throw new Error(`HTTP ${response.status}`);
		const type = response.headers.get("content-type") ?? "";
		const base64 = Buffer.from(await response.arrayBuffer()).toString("base64");
		const result = await page.evaluate(
			async ({ base64, type }) => {
				const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
				// @ts-expect-error: the bundle above defines it on the page.
				return (await window.hashImage(new Blob([bytes], { type }))) as string | null;
			},
			{ base64, type }
		);
		if (!result) throw new Error("the browser couldn't read it");
		return result;
	} catch (e) {
		console.warn(`  skipped ${url}: ${(e as Error).message}`);
		return "";
	}
}

// Eight at a time: the time goes into downloading, not hashing.
const jobs = todo.flatMap((skin) =>
	skin.preview_images.flatMap((url, i) => (skin.preview_hashes?.[i] ? [] : [{ skin, i, url }]))
);
const found = new Map<string, string[]>(
	todo.map((skin) => [skin._id, skin.preview_images.map((_, i) => skin.preview_hashes?.[i] ?? "")])
);
let done = 0;
let next = 0;
await Promise.all(
	Array.from({ length: 8 }, async () => {
		while (next < jobs.length) {
			const { skin, i, url } = jobs[next++];
			found.get(skin._id)![i] = await hash(url);
			process.stdout.write(`\r  hashed ${++done}/${jobs.length}`);
		}
	})
);
const updates = todo.map((skin) => ({
	id: skin._id,
	preview_images: skin.preview_images,
	preview_hashes: found.get(skin._id)!
}));
await browser.close();
console.log();

// Batches keep each `convex run` argument a reasonable size.
let updated = 0;
for (let i = 0; i < updates.length; i += 50) {
	const result = (await convex("skins:setPreviewHashes", { skins: updates.slice(i, i + 50) })) as {
		updated: number;
	};
	updated += result.updated;
}
console.log(`Saved hashes on ${updated} skins.`);
