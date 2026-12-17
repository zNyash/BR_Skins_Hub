/**
 * One-off: adds Kurumiw's skins (https://github.com/Kurumiww/w/blob/main/skins.md) to the site and
 * to their profile, in the list's order. Each .osk is copied to our Drive as the main source; their
 * own link stays as the second. Screenshots are copied to UploadThing.
 *
 * Usage: bun --preload ./scripts/kit-shim.ts scripts/import-kurumiw.ts [--prod] [--run]
 * Without --run it's a dry run: it downloads and checks every .osk but uploads and writes nothing.
 * Drive and UploadThing keys come from the env (Bun loads .env; pass --env-file for other values).
 * A rerun skips the skins it already created.
 */
import { UTApi } from "uploadthing/server";
import { createDrive, directDownloadUrl } from "$lib/server/drive";
import { directDriveLink } from "$convex/lib/links";
import { sourcesOf } from "$convex/lib/sources";
import type { Doc } from "../convex/_generated/dataModel";

const LIST = "https://raw.githubusercontent.com/Kurumiww/w/main/skins.md";
const KURUMIW = 11415687;
const EXPECTED = 31;

const args = process.argv.slice(2);
const prod = args.includes("--prod");
const run = args.includes("--run");

// Only where the name makes the original skinner clear; everything else is Kurumiw's alone.
const AUTHORS: Record<string, string> = {
	"azerite edit": "Kurumiw, Azerite",
	"vaxei nomod": "Kurumiw, Vaxei",
	rafisss: "Kurumiw, Rafis",
	"pink rafis kurumiw": "Kurumiw, Rafis",
	"Kurumi rafis": "Kurumiw, Rafis",
	"subahibi tekkito": "Kurumiw, Tekkito",
	Delis: "Kurumiw, Delis",
	CharleLee: "Kurumiw, CharleLee"
};

type Entry = { name: string; link: string; image: string | null; author: string };
type Checked = Entry & { bytes: Uint8Array | null; problem: string | null; taken: boolean };

async function convex(fn: string, fnArgs: object = {}): Promise<unknown> {
	const proc = Bun.spawn(
		["bunx", "convex", "run", fn, JSON.stringify(fnArgs), ...(prod ? ["--prod"] : [])],
		{ stdout: "pipe", stderr: "inherit" }
	);
	const out = await new Response(proc.stdout).text();
	if ((await proc.exited) !== 0) throw new Error(`convex run ${fn} failed`);
	return JSON.parse(out);
}

const host = (url: string) => new URL(url).hostname;
const isDiscord = (url: string) => host(url) === "cdn.discordapp.com";

function parse(markdown: string): Entry[] {
	const entries: Entry[] = [];
	const re = /^# \[([^\]]+)\]\((\S+?)\)\s*\n!\[\]\((\S+?)\)/gm;
	for (const [, name, link, image] of markdown.matchAll(re)) {
		// Discord attachment links have expired; a skin with only such a download is left out.
		if (isDiscord(link)) continue;
		entries.push({
			name: name.trim(),
			link,
			image: isDiscord(image) ? null : image,
			author: AUTHORS[name.trim()] ?? "Kurumiw"
		});
	}
	return entries;
}

async function mediafireFile(page: string): Promise<string> {
	const html = await (await fetch(page)).text();
	const direct = /href="(https?:\/\/download[^"]*\.mediafire\.com\/[^"]+)"/.exec(html)?.[1];
	if (!direct) throw new Error("no download link on the MediaFire page");
	return direct;
}

async function download(link: string): Promise<Uint8Array> {
	const url =
		host(link) === "drive.google.com"
			? (directDownloadUrl(directDriveLink(link)) ?? link)
			: host(link).endsWith("mediafire.com")
				? await mediafireFile(link)
				: link;
	const response = await fetch(url);
	if (!response.ok) throw new Error(`HTTP ${response.status}`);
	const bytes = new Uint8Array(await response.arrayBuffer());
	// An .osk is a zip; anything else is an error page.
	if (bytes[0] !== 0x50 || bytes[1] !== 0x4b || bytes[2] !== 0x03 || bytes[3] !== 0x04) {
		throw new Error(`not an .osk (${response.headers.get("content-type")})`);
	}
	return bytes;
}

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

// ----- Read and check -----
const entries = parse(await (await fetch(LIST)).text());
if (entries.length !== EXPECTED) {
	console.error(`Expected ${EXPECTED} skins, found ${entries.length}. Check the list first.`);
	process.exit(1);
}

const live = (await convex("skins:list")) as Doc<"skins">[];
const done = (e: Entry) =>
	live.some(
		(s) => s.name === e.name && sourcesOf(s).some((d) => d.url === directDriveLink(e.link))
	);
const taken = (e: Entry) => !done(e) && live.some((s) => s.name === e.name);

const checked: Checked[] = [];
for (const entry of entries) {
	if (done(entry)) {
		checked.push({ ...entry, bytes: null, problem: "already imported", taken: false });
		continue;
	}
	try {
		checked.push({
			...entry,
			bytes: await download(entry.link),
			problem: null,
			taken: taken(entry)
		});
	} catch (e) {
		checked.push({ ...entry, bytes: null, problem: (e as Error).message, taken: taken(entry) });
	}
}

console.log(`\n${prod ? "PROD" : "dev"} · ${run ? "RUN" : "dry run"} · ${checked.length} skins\n`);
for (const [i, c] of checked.entries()) {
	const status = c.problem ?? (c.taken ? "NAME TAKEN" : `ok, ${mb(c.bytes!.length)}`);
	console.log(
		`${String(i + 1).padStart(2)}. ${c.name}  ·  ${c.author}\n` +
			`    1: (our Drive)  2: ${c.link}\n` +
			`    image: ${c.image ? host(c.image) : "none"}  ·  ${status}`
	);
}

const todo = checked.filter((c) => c.bytes && !c.taken);
const blocked = checked.filter((c) => c.taken);
if (!run) {
	console.log(`\nWould import ${todo.length}. Nothing was uploaded or written.`);
	process.exit(0);
}
if (blocked.length > 0) {
	console.error(`\nStopping: ${blocked.map((c) => c.name).join(", ")} already exist on the site.`);
	process.exit(1);
}

// ----- Import, in the list's order -----
const { GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REFRESH_TOKEN, GOOGLE_DRIVE_FOLDER_ID } =
	process.env;
if (
	!GOOGLE_CLIENT_ID ||
	!GOOGLE_CLIENT_SECRET ||
	!GOOGLE_REFRESH_TOKEN ||
	!GOOGLE_DRIVE_FOLDER_ID
) {
	throw new Error("Drive env vars missing");
}
const drive = createDrive({
	clientId: GOOGLE_CLIENT_ID,
	clientSecret: GOOGLE_CLIENT_SECRET,
	refreshToken: GOOGLE_REFRESH_TOKEN,
	folderId: GOOGLE_DRIVE_FOLDER_ID
});
const utapi = new UTApi();

async function toDrive(name: string, bytes: Uint8Array): Promise<string> {
	const uploadUrl = await drive.startUpload({
		fileName: `${name}.osk`,
		size: bytes.length,
		skinName: name,
		origin: "http://localhost"
	});
	const response = await fetch(uploadUrl, { method: "PUT", body: bytes });
	if (!response.ok) throw new Error(`Drive upload: HTTP ${response.status}`);
	return await drive.publish((await response.json()).id);
}

async function toUploadThing(image: string, name: string): Promise<string> {
	const response = await fetch(image);
	if (!response.ok) throw new Error(`screenshot: HTTP ${response.status}`);
	const type = response.headers.get("content-type") ?? "image/png";
	const ext = type.split("/")[1]?.split(";")[0] ?? "png";
	const file = new File([await response.arrayBuffer()], `${name}.${ext}`, { type });
	const { data, error } = await utapi.uploadFiles(file);
	if (error) throw new Error(`UploadThing: ${error.message}`);
	return data.ufsUrl;
}

const results: string[] = [];
for (const c of checked) {
	if (!c.bytes) {
		results.push(`skipped  ${c.name}: ${c.problem}`);
		continue;
	}
	try {
		const preview = c.image ? await toUploadThing(c.image, c.name) : null;
		const ours = await toDrive(c.name, c.bytes);
		const { created } = (await convex("importSkins:createOne", {
			osu_id: KURUMIW,
			name: c.name,
			author: c.author,
			sources: [{ url: ours }, { url: c.link }],
			preview_images: preview ? [preview] : []
		})) as { created: boolean };
		results.push(`${created ? "created" : "existed"}  ${c.name}`);
	} catch (e) {
		results.push(`FAILED   ${c.name}: ${(e as Error).message}`);
	}
	console.log(results.at(-1));
}

console.log(`\n${results.join("\n")}`);
console.log(`\nNext: bun scripts/backfill-preview-hashes.ts${prod ? " --prod" : ""}`);
