// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const MOD = 2;
const SELF = 3;
const OTHER = 4;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

const status = (code: number) =>
	expect.objectContaining({ data: expect.objectContaining({ status: code }) });

async function setup() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		await ctx.db.insert("roles", { osu_id: MOD, role: "moderator", added_by: OWNER });
		await ctx.db.insert("authUsers", { osu_id: SELF, username: "self" });
		await ctx.db.insert("authUsers", { osu_id: MOD, username: "mod" });
		const self = await ctx.db.insert("players", { name: "self", osu_id: SELF });
		const other = await ctx.db.insert("players", { name: "other", osu_id: OTHER });
		const skins = [];
		for (let i = 0; i < 6; i++) {
			skins.push(await ctx.db.insert("skins", { name: `Skin ${i}`, preview_images: [] }));
		}
		const goneDevice = await ctx.db.insert("devices", {
			name: "Old Tablet",
			type: "tablet",
			deleted_at: Date.now(),
			deleted_by: OWNER
		});
		return { self, other, skins, goneDevice };
	});
	return { t, ...ids };
}

type T = Awaited<ReturnType<typeof setup>>["t"];
const file = (
	t: T,
	target_type: "player" | "skin" | "device",
	target_id: string,
	reason: "wrong_info" | "broken_download" | "other" = "wrong_info",
	actor = SELF
) => t.mutation(api.reports.file, { secret, actor_osu_id: actor, target_type, target_id, reason });
const decide = (t: T, id: string, s: "resolved" | "dismissed", note?: string) =>
	t.mutation(api.reports.decide, { secret, actor_osu_id: MOD, id, status: s, note });
const openList = (t: T) => t.query(api.reports.open, { secret, actor_osu_id: MOD });
const inboxOf = (t: T, osu_id: number) =>
	t.run((ctx) =>
		ctx.db
			.query("inbox")
			.withIndex("by_recipient", (q) => q.eq("osu_id", osu_id))
			.collect()
	);

describe("file", () => {
	it("files a report on another player", async () => {
		const { t, other } = await setup();
		await file(t, "player", other);
		const rows = await openList(t);
		expect(rows).toHaveLength(1);
		expect(rows[0]).toMatchObject({ status: "open", reporter_osu_id: SELF, reporter_name: "self" });
		expect(rows[0].target).toEqual({ name: "other", path: `/player/${OTHER}` });
	});

	it("refuses reporting your own page", async () => {
		const { t, self } = await setup();
		await expect(file(t, "player", self)).rejects.toEqual(status(403));
	});

	it("refuses a second open report on the same target", async () => {
		const { t, other } = await setup();
		await file(t, "player", other);
		await expect(file(t, "player", other)).rejects.toEqual(status(409));
		const [row] = await openList(t);
		await decide(t, row._id, "dismissed");
		await file(t, "player", other);
		expect(await openList(t)).toHaveLength(1);
	});

	it("refuses a sixth open report", async () => {
		const { t, skins } = await setup();
		for (const id of skins.slice(0, 5)) await file(t, "skin", id);
		await expect(file(t, "skin", skins[5])).rejects.toEqual(status(429));
		expect(await openList(t)).toHaveLength(5);
	});

	it("refuses broken download on a player", async () => {
		const { t, other } = await setup();
		await expect(file(t, "player", other, "broken_download")).rejects.toEqual(status(400));
	});

	it("refuses a deleted device", async () => {
		const { t, goneDevice } = await setup();
		await expect(file(t, "device", goneDevice)).rejects.toEqual(status(404));
	});
});

describe("decide", () => {
	it("lets a Moderator decide and tells the reporter", async () => {
		const { t, other } = await setup();
		await file(t, "player", other);
		const [row] = await openList(t);
		await decide(t, row._id, "resolved", "fixed");
		expect(await inboxOf(t, SELF)).toEqual([
			expect.objectContaining({ kind: "report_resolved", target_name: "other", reason: "fixed" })
		]);
	});

	it("refuses deciding twice and sends one message", async () => {
		const { t, other } = await setup();
		await file(t, "player", other);
		const [row] = await openList(t);
		await decide(t, row._id, "resolved");
		await expect(decide(t, row._id, "dismissed")).rejects.toEqual(status(409));
		expect(await inboxOf(t, SELF)).toHaveLength(1);
	});

	it("decides on a deleted target without its name", async () => {
		const { t, skins } = await setup();
		await file(t, "skin", skins[0]);
		const [row] = await openList(t);
		await t.run((ctx) => ctx.db.patch(skins[0], { deleted_at: Date.now(), deleted_by: OWNER }));
		await decide(t, row._id, "dismissed");
		const [message] = await inboxOf(t, SELF);
		expect(message.kind).toBe("report_dismissed");
		expect(message.target_name).toBeUndefined();
	});
});

describe("reports about staff themselves", () => {
	it("hides a report about a Moderator's own page from them and refuses their decision", async () => {
		const { t } = await setup();
		const modPage = await t.run((ctx) => ctx.db.insert("players", { name: "mod", osu_id: MOD }));
		await file(t, "player", modPage);
		expect(await openList(t)).toEqual([]);
		expect(await t.query(api.reports.openCount, { secret, actor_osu_id: MOD })).toBe(0);
		const [row] = await t.query(api.reports.open, { secret, actor_osu_id: OWNER });
		await expect(decide(t, row._id, "dismissed")).rejects.toEqual(status(403));
		expect(await t.query(api.reports.open, { secret, actor_osu_id: OWNER })).toHaveLength(1);
	});
});

describe("handled", () => {
	it("lists handled reports newest first and names the handler", async () => {
		const { t, skins } = await setup();
		vi.useFakeTimers();
		for (const id of skins.slice(0, 3)) await file(t, "skin", id);
		const open = await openList(t);
		await decide(t, open[0]._id, "resolved");
		vi.advanceTimersByTime(1000);
		await decide(t, open[1]._id, "dismissed");
		vi.useRealTimers();
		const rows = await t.query(api.reports.handled, { secret, actor_osu_id: MOD });
		expect(rows.map((r) => r._id)).toEqual([open[1]._id, open[0]._id]);
		expect(rows[0].handler_name).toBe("mod");
		expect(await t.query(api.reports.openCount, { secret, actor_osu_id: MOD })).toBe(1);
	});
});
