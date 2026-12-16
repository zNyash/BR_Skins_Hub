import { unzipSync, zipSync } from "fflate";
import { isJunk, missingSdFiles, poolSize, runPool } from "./osk-optimize";
import { runPngJob, type PngJob } from "./png-jobs";
import type { OskStatus } from "./drive-upload";
import type { TKey } from "$lib/i18n/dict";

export type OptimizeMessage =
	| { type: "status"; status: OskStatus }
	| { type: "done"; bytes: Uint8Array; sdAdded: number }
	| { type: "error"; message: string };

const post = (message: OptimizeMessage, transfer: Transferable[] = []) =>
	self.postMessage(message, { transfer });

// Labels are dictionary keys: the worker has no dictionary, the page translates them.
const status = (label: TKey, percent: number | null = null) =>
	post({ type: "status", status: { label, percent } });

const counted = (label: TKey, done: number, total: number) =>
	post({
		type: "status",
		status: { label, params: { done, total }, percent: Math.round((done / total) * 100) }
	});

type Lane = (job: PngJob) => Promise<Uint8Array | null>;

/**
 * One lane per PNG worker, so the images are optimized on every core at once. A browser that
 * can't start a worker from a worker gets a single lane that runs the jobs right here, and so
 * does a lane whose worker fails to load.
 */
function startLanes(count: number): { lanes: Lane[]; stop: () => void } {
	if (typeof Worker === "undefined") return { lanes: [runPngJob], stop: () => {} };
	const workers = Array.from(
		{ length: count },
		() => new Worker(new URL("./png.worker.ts", import.meta.url), { type: "module" })
	);
	const lanes = workers.map((worker): Lane => {
		let broken = false;
		return (job) => {
			if (broken) return runPngJob(job);
			return new Promise((resolve) => {
				worker.onmessage = ({ data }: MessageEvent<Uint8Array | null>) => resolve(data);
				worker.onerror = (e) => {
					e.preventDefault();
					broken = true;
					resolve(runPngJob(job));
				};
				// A copy to transfer: unzipped files can be views into one shared buffer.
				const bytes = job.bytes.slice();
				worker.postMessage({ kind: job.kind, bytes }, [bytes.buffer]);
			});
		};
	});
	return { lanes, stop: () => workers.forEach((worker) => worker.terminate()) };
}

self.onmessage = async (event: MessageEvent<File>) => {
	let stop = () => {};
	try {
		status("dashboard.upload.unzipping");
		const all = unzipSync(new Uint8Array(await event.data.arrayBuffer()));
		const files = new Map<string, Uint8Array>();
		for (const [path, bytes] of Object.entries(all)) {
			// Directory entries end with "/"; the file paths recreate the folders.
			if (!path.endsWith("/") && !isJunk(path)) files.set(path, bytes);
		}

		const pngs = [...files.keys()].filter((path) => /\.png$/i.test(path));
		const missing = missingSdFiles([...files.keys()]);
		const pool = startLanes(poolSize(navigator.hardwareConcurrency, pngs.length));
		stop = pool.stop;

		// One queue, so no core waits for a phase to end: the SDs go first because they read the
		// untouched HD bytes, then the compressing. Biggest first inside each, so a big image
		// doesn't run alone at the end.
		const biggestFirst = (a: PngJob, b: PngJob) => b.bytes.length - a.bytes.length;
		const sdJobs = missing
			.map(({ hd, sd }) => ({ kind: "sd" as const, path: sd, bytes: files.get(hd)! }))
			.sort(biggestFirst);
		const shrinkJobs = pngs
			.map((path) => ({ kind: "shrink" as const, path, bytes: files.get(path)! }))
			.sort(biggestFirst);

		const jobs = [...sdJobs, ...shrinkJobs];
		let [sdDone, shrinkDone, sdAdded] = [0, 0, 0];
		const progress = () =>
			sdDone < sdJobs.length
				? counted("dashboard.upload.making_sd", sdDone, sdJobs.length)
				: counted("dashboard.upload.compressing", shrinkDone, shrinkJobs.length);
		if (jobs.length) progress();
		const results = await runPool(jobs, pool.lanes.length, async (job, lane) => {
			const out = await pool.lanes[lane](job);
			if (job.kind === "sd") sdDone++;
			else shrinkDone++;
			progress();
			return out;
		});
		jobs.forEach((job, i) => {
			if (!results[i]) return;
			files.set(job.path, results[i]);
			if (job.kind === "sd") sdAdded++;
		});
		// Frees the workers' memory before zipping.
		stop();

		status("dashboard.upload.packaging");
		// Max deflate for everything: even PNGs often shrink further, and it's never much bigger.
		const zipped = zipSync(Object.fromEntries(files), { level: 9 });
		post({ type: "done", bytes: zipped, sdAdded }, [zipped.buffer]);
	} catch (e) {
		post({ type: "error", message: (e as Error).message });
	} finally {
		stop();
	}
};
