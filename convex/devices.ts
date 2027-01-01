import { v } from "convex/values";
import { internal } from "./_generated/api";
import {
	internalAction,
	internalMutation,
	internalQuery,
	query,
	type QueryCtx
} from "./_generated/server";
import { changedFields, logActivity } from "./lib/activity";
import {
	cleanDevice,
	deleteError,
	deviceEditError,
	relinkNeeded,
	type DeviceInput
} from "./lib/devices";
import { fail, staffMutation } from "./lib/functions";
import { can } from "./lib/roles";
import { sameValue } from "./lib/setup";
import { isLive, live } from "./lib/live";
import { clearDeviceLinks } from "./lib/setupLinks";
import {
	OTD_BRANCH,
	OTD_REPO,
	changedEntries,
	otdEntries,
	blobUrl,
	configFromBlob
} from "./lib/otd";
import { deviceFields, deviceType } from "./validators";
import type { Id } from "./_generated/dataModel";

function normalizeDeviceId(ctx: QueryCtx, id: string): Id<"devices"> {
	return ctx.db.normalizeId("devices", id) ?? fail(404, "errors.device.not_found");
}

export const list = query({
	args: {},
	handler: async (ctx) => live(await ctx.db.query("devices").collect())
});

export const listByType = query({
	args: { type: deviceType },
	handler: async (ctx, { type }) => {
		const devices = await ctx.db
			.query("devices")
			.withIndex("by_type", (q) => q.eq("type", type))
			.collect();
		return live(devices)
			.map(({ _id, name, image_url, full_w, full_h, colors }) => ({
				_id,
				name,
				image_url,
				full_w,
				full_h,
				colors
			}))
			.sort((a, b) => a.name.localeCompare(b.name));
	}
});

export const lastSync = query({
	args: {},
	handler: async (ctx) => (await ctx.db.query("deviceSync").order("desc").first()) ?? null
});

// Creating is part of the request queue (a device for a model players typed); editing is not.
export const upsert = staffMutation("requests.handle")({
	args: { id: v.optional(v.string()), ...deviceFields },
	handler: async (ctx, { id, ...input }) => {
		if (id !== undefined && !can(ctx.role, "content.edit")) fail(403, "errors.access.denied");
		const current = id === undefined ? null : await ctx.db.get(normalizeDeviceId(ctx, id));
		if (id !== undefined && !isLive(current)) fail(404, "errors.device.not_found");

		const all = live(await ctx.db.query("devices").collect());
		const problem = deviceEditError(input, current, all);
		if (problem) fail(problem.status, problem.key, problem.params);

		const cleaned = cleanDevice(input);
		// A save that changes nothing leaves the "updated" date alone.
		const fields = current ? changedDeviceFields(current, cleaned) : [];
		if (current && fields.length === 0) return current._id;

		const device = { ...cleaned, updated_at: Date.now() };
		let deviceId: Id<"devices">;
		if (!current) {
			deviceId = await ctx.db.insert("devices", device);
		} else {
			if (current.type !== input.type) await clearDeviceLinks(ctx.db, current._id);
			// replace() drops what isn't sent (a removed image, sizes of a non-tablet); OTD bookkeeping stays.
			await ctx.db.replace(current._id, {
				...device,
				otd_path: current.otd_path,
				otd_sha: current.otd_sha
			});
			deviceId = current._id;
		}
		if (relinkNeeded(input, current))
			await ctx.scheduler.runAfter(0, internal.setupLinks.relinkAll, {});
		await logActivity(ctx, ctx.actorOsuId, {
			area: "devices",
			...(current ? { action: "edited", fields } : { action: "added" }),
			...deviceTarget(deviceId, cleaned.name)
		});
		return deviceId;
	}
});

const deviceTarget = (id: Id<"devices">, name: string) => ({
	target_type: "device" as const,
	target_id: id as string,
	target_name: name
});

/** What a save changes. A device with colors shows its first color's photo as its own, so there
 * only the colors count. */
function changedDeviceFields(current: DeviceInput, next: DeviceInput): string[] {
	const { image_url, ...rest } = next;
	const shown = {
		name: rest.name,
		type: rest.type,
		// null, not undefined: a save drops what it doesn't send.
		full_w: rest.full_w ?? null,
		full_h: rest.full_h ?? null,
		colors: rest.colors ?? null
	};
	const fields = changedFields({ ...current }, shown);
	const photoChanged = !sameValue(current.image_url || null, image_url || null);
	return photoChanged && !fields.includes("colors") ? [...fields, "image_url"] : fields;
}

export const remove = staffMutation("content.delete")({
	args: { id: v.string() },
	handler: async (ctx, { id }) => {
		const device = await ctx.db.get(normalizeDeviceId(ctx, id));
		if (!isLive(device)) fail(404, "errors.device.not_found");
		const problem = deleteError(device);
		if (problem) fail(problem.status, problem.key, problem.params);
		// Soft: setups keep their link (shown unlinked) and get it back on restore.
		await ctx.db.patch(device._id, { deleted_at: Date.now(), deleted_by: ctx.actorOsuId });
		await logActivity(ctx, ctx.actorOsuId, {
			area: "devices",
			action: "deleted",
			...deviceTarget(device._id, device.name)
		});
	}
});

export const requestSync = staffMutation("content.edit")({
	args: {},
	handler: async (ctx) => {
		await ctx.scheduler.runAfter(0, internal.devices.syncOtd, {});
	}
});

/* -------------------------- */
/* OpenTabletDriver sync      */
/* -------------------------- */
export const otdShas = internalQuery({
	args: {},
	handler: async (ctx) => {
		const devices = await ctx.db.query("devices").collect();
		const shas: Record<string, string> = {};
		for (const d of devices) if (d.otd_path && d.otd_sha) shas[d.otd_path] = d.otd_sha;
		return shas;
	}
});

const otdRow = v.object({
	otd_path: v.string(),
	otd_sha: v.string(),
	name: v.string(),
	full_w: v.number(),
	full_h: v.number()
});

export const applyOtdBatch = internalMutation({
	args: { rows: v.array(otdRow) },
	handler: async (ctx, { rows }) => {
		let added = 0;
		let updated = 0;
		for (const row of rows) {
			// Looked up inside the mutation, so two overlapping syncs never create the same tablet twice.
			const existing = await ctx.db
				.query("devices")
				.withIndex("by_otd_path", (q) => q.eq("otd_path", row.otd_path))
				.first();
			if (existing) {
				await ctx.db.patch(existing._id, row);
				updated++;
			} else {
				await ctx.db.insert("devices", { ...row, type: "tablet" });
				added++;
			}
		}
		if (added + updated > 0) await ctx.scheduler.runAfter(0, internal.setupLinks.relinkAll, {});
		return { added, updated };
	}
});

export const recordSync = internalMutation({
	args: {
		ran_at: v.number(),
		ok: v.boolean(),
		added: v.number(),
		updated: v.number(),
		skipped: v.array(v.string()),
		error: v.optional(v.string())
	},
	handler: async (ctx, run) => {
		for (const old of await ctx.db.query("deviceSync").collect()) await ctx.db.delete(old._id);
		await ctx.db.insert("deviceSync", run);
	}
});

const DOWNLOADS_IN_FLIGHT = 8;

function githubHeaders(): Record<string, string> {
	const headers: Record<string, string> = { "User-Agent": "br-skins-hub" };
	// The repo is public, but Convex's shared IPs exhaust GitHub's anonymous limit (60/hour per IP).
	const token = process.env.GITHUB_TOKEN;
	if (token) headers.Authorization = `Bearer ${token}`;
	return headers;
}

async function fetchJson(url: string, headers: Record<string, string>): Promise<unknown> {
	// A hung request fails after 20s instead of holding the whole sync.
	const res = await fetch(url, { headers, signal: AbortSignal.timeout(20_000) });
	if (!res.ok) {
		const detail = ((await res.json().catch(() => null)) as { message?: string } | null)?.message;
		throw new Error(`GitHub ${res.status} for ${url}${detail ? `: ${detail}` : ""}`);
	}
	return res.json();
}

async function mapLimited<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
	const results: R[] = new Array(items.length);
	let next = 0;
	async function worker() {
		while (next < items.length) {
			const i = next++;
			results[i] = await fn(items[i]);
		}
	}
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
	return results;
}

// One API call lists every file with its sha; only files whose sha changed are downloaded.
export const syncOtd = internalAction({
	args: {},
	handler: async (ctx) => {
		const ran_at = Date.now();
		try {
			const headers = githubHeaders();
			const tree = (await fetchJson(
				`https://api.github.com/repos/${OTD_REPO}/git/trees/${OTD_BRANCH}?recursive=1`,
				{ ...headers, Accept: "application/vnd.github+json" }
			)) as Parameters<typeof otdEntries>[0];
			const stored = new Map(Object.entries(await ctx.runQuery(internal.devices.otdShas, {})));
			const changed = changedEntries(otdEntries(tree), stored);

			const api = { ...headers, Accept: "application/vnd.github+json" };
			const parsed = await mapLimited(changed, DOWNLOADS_IN_FLIGHT, async (entry) => {
				try {
					return { entry, config: configFromBlob(await fetchJson(blobUrl(entry.sha), api)) };
				} catch {
					return { entry, config: null };
				}
			});

			// A file that doesn't parse is skipped: no row, or its old row and sha stay, so it's retried next run.
			const skipped = parsed.filter((p) => !p.config).map((p) => p.entry.otdPath);
			const rows = parsed.flatMap(({ entry, config }) =>
				config ? [{ otd_path: entry.otdPath, otd_sha: entry.sha, ...config }] : []
			);

			const { added, updated } = await ctx.runMutation(internal.devices.applyOtdBatch, { rows });
			await ctx.runMutation(internal.devices.recordSync, {
				ran_at,
				ok: true,
				added,
				updated,
				skipped
			});
		} catch (e) {
			await ctx.runMutation(internal.devices.recordSync, {
				ran_at,
				ok: false,
				added: 0,
				updated: 0,
				skipped: [],
				error: (e as Error).message
			});
			throw e;
		}
	}
});
