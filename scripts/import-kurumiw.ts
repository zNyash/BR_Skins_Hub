/**
 * One-off: adds Kurumiw's skins (https://github.com/Kurumiww/w/blob/main/skins.md) to the site and
 * to their profile, in the list's order. Each .osk is copied to our Drive as the main source; their
 * own link stays as the second. Screenshots are copied to UploadThing.
 *
 * Usage: bun --preload ./scripts/kit-shim.ts scripts/import-kurumiw.ts [--prod] [--run]
 * Without --run it's a dry run: it downloads and checks every .osk and screenshot but uploads and
 * writes nothing. The real run does the same checks first and stops if anything is wrong, then
 * stops at the first skin that fails: going on would put that skin last on a rerun.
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

// Kurumiw plus the author named inside the .osk, or in the skin's name; the rest are Kurumiw's alone.
const AUTHORS: Record<string, string> = {
	"azerite edit": "Kurumiw, Azerite",
	"tsukasa hyeok": "Kurumiw, Any_Curve",
	"vaxei nomod": "Kurumiw, Seouless + Various Artists",
	aaaaaa: "Kurumiw, DDK RPK",
	rafisss: "Kurumiw, DDK RPK",
	"subahibi fnidksanf": "Kurumiw, 9+various",
	"pink rafis kurumiw": "Kurumiw, Rafis",
	"subahibi tekkito": "Kurumiw, 9+various",
	subahibi: "Kurumiw, DDK RPK",
	"yugen emilia": "Kurumiw, [Garin]",
	"Kurumi seoul v11": "Kurumiw, Seouless",
	"emilia edit": "Kurumiw, Pannari",
	Delis: "Kurumiw, [Garin] + Aristia + Various",
	CharleLee: "Kurumiw, CharleLee",
	Gambler: "Kurumiw, ThePooN",
	Chroma: "Kurumiw, Breic (all)",
	"Andros Varvalian": "Kurumiw, [Garin] + Aristia + Various",
	"Purple Boop": "Kurumiw, ryuk",
	Jace: "Kurumiw, cy+drs+freeze"
};

// Its Drive link is dead (404, 2027-01-01).
const LEFT_OUT = ["Kurumi rafis"];

type Entry = { name: string; link: string; image: string | null; author: string };
type Files = { osk: Uint8Array<ArrayBuffer>; screenshot: File | null };
type Checked = Entry & { imported: boolean; files: Files | null; problem: string | null };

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

async function downloadOsk(link: string): Promise<Files["osk"]> {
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

async function downloadScreenshot(image: string, name: string): Promise<File> {
	const response = await fetch(image);
	if (!response.ok) throw new Error(`screenshot: HTTP ${response.status}`);
	const type = response.headers.get("content-type")?.split(";")[0] ?? "";
	if (!type.startsWith("image/")) throw new Error(`screenshot: not an image (${type})`);
	return new File([await response.arrayBuffer()], `${name}.${type.split("/")[1]}`, { type });
}

const mb = (bytes: number) => `${(bytes / 1024 / 1024).toFixed(1)} MB`;

// ----- Read and check -----
const listed = parse(await (await fetch(LIST)).text());
if (listed.length !== EXPECTED) {
	console.error(`Expected ${EXPECTED} skins, found ${listed.length}. Check the list first.`);
	process.exit(1);
}

const entries = listed.filter((e) => !LEFT_OUT.includes(e.name));

const page = (await convex("players:get", { osu_id: KURUMIW })) as { skins: unknown[] } | null;
if (!page) {
	console.error("Kurumiw has no public page on the site (missing, hidden or deleted).");
	process.exit(1);
}

const live = (await convex("skins:list")) as Doc<"skins">[];

async function check(entry: Entry): Promise<Checked> {
	const sameLink = live.find((s) =>
		sourcesOf(s).some((d) => d.url === directDriveLink(entry.link))
	);
	if (sameLink?.name === entry.name) {
		return { ...entry, imported: true, files: null, problem: null };
	}
	const unusable = (problem: string) => ({ ...entry, imported: false, files: null, problem });
	if (sameLink) return unusable(`same link as "${sameLink.name}" on the site`);
	if (live.some((s) => s.name === entry.name)) return unusable("NAME TAKEN");
	try {
		const osk = await downloadOsk(entry.link);
		const screenshot = entry.image ? await downloadScreenshot(entry.image, entry.name) : null;
		return { ...entry, imported: false, files: { osk, screenshot }, problem: null };
	} catch (e) {
		return unusable((e as Error).message);
	}
}

function statusOf(c: Checked): string {
	if (c.imported) return "already imported";
	if (c.files) return `ok, ${mb(c.files.osk.length)}`;
	return `PROBLEM: ${c.problem}`;
}

const checked: Checked[] = [];
for (const entry of entries) checked.push(await check(entry));

console.log(`\n${prod ? "PROD" : "dev"} · ${run ? "RUN" : "dry run"} · ${checked.length} skins`);
console.log(`Kurumiw's page has ${page.skins.length} skins now; new ones go after them.\n`);
for (const [i, c] of checked.entries()) {
	console.log(
		`${String(i + 1).padStart(2)}. ${c.name}  ·  ${c.author}\n` +
			`    1: (our Drive)  2: ${c.link}\n` +
			`    image: ${c.image ? host(c.image) : "none"}  ·  ${statusOf(c)}`
	);
}

const problems = checked.filter((c) => c.problem);
if (!run) {
	const ready = checked.filter((c) => c.files).length;
	console.log(
		`\n${ready} ready, ${problems.length} with a problem. Nothing was uploaded or written.`
	);
	process.exit(0);
}
if (problems.length > 0) {
	console.error(
		`\nStopping, nothing written. Fix first: ${problems.map((c) => c.name).join(", ")}`
	);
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

async function toDrive(name: string, bytes: Files["osk"]): Promise<string> {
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

async function toUploadThing(file: File): Promise<string> {
	const { data, error } = await utapi.uploadFiles(file);
	if (error) throw new Error(`UploadThing: ${error.message}`);
	return data.ufsUrl;
}

async function importSkin(c: Checked, files: Files) {
	const preview = files.screenshot && (await toUploadThing(files.screenshot));
	const ours = await toDrive(c.name, files.osk);
	await convex("importSkins:createOne", {
		osu_id: KURUMIW,
		name: c.name,
		author: c.author,
		sources: [{ url: ours }, { url: c.link }],
		preview_images: preview ? [preview] : []
	});
}

for (const c of checked) {
	if (!c.files) {
		console.log(`already there  ${c.name}`);
		continue;
	}
	try {
		await importSkin(c, c.files);
		console.log(`created  ${c.name}`);
	} catch (e) {
		console.error(`FAILED   ${c.name}: ${(e as Error).message}`);
		console.error("Stopped here to keep the list's order. Run it again to go on from this skin.");
		process.exit(1);
	}
}

console.log(`\nNext: bun scripts/backfill-preview-hashes.ts${prod ? " --prod" : ""}`);
