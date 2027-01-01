// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import type { ActivityEntry } from "./lib/activity";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const ANA = 2;
const MOD = 3;
const GONE = 4;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
});

const denied = expect.objectContaining({ data: expect.objectContaining({ status: 403 }) });

/** Ana is an admin with a page, Mod a moderator, and GONE was on the team once. */
async function setup() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		await ctx.db.insert("roles", { osu_id: ANA, role: "admin", added_by: OWNER });
		await ctx.db.insert("roles", { osu_id: MOD, role: "moderator", added_by: OWNER });
		await ctx.db.insert("authUsers", { osu_id: ANA, username: "Ana" });
		const anaPage = await ctx.db.insert("players", { name: "Ana", osu_id: ANA });
		const device = await ctx.db.insert("devices", { name: "G Pro", type: "mouse" });
		const other = await ctx.db.insert("devices", { name: "Viper", type: "mouse" });
		return { anaPage, device, other };
	});
	const write = (actor_osu_id: number, entry: ActivityEntry) =>
		t.run((ctx) => ctx.db.insert("staffActivity", { actor_osu_id, ...entry }));
	const list = (
		actor: number,
		filter: { actor?: number; area?: ActivityEntry["area"] } = {},
		cursor: string | null = null,
		numItems = 50
	) =>
		t.query(api.activity.list, {
			secret,
			actor_osu_id: actor,
			...filter,
			paginationOpts: { numItems, cursor }
		});
	return { t, ...ids, write, list };
}

const skin = (target_name: string): ActivityEntry => ({
	area: "skins",
	action: "edited",
	target_name
});
const names = (r: { page: { target_name?: string }[] }) => r.page.map((l) => l.target_name);

describe("list", () => {
	it("is newest first, with who did it", async () => {
		const { write, list } = await setup();
		await write(ANA, skin("old"));
		await write(GONE, skin("new"));
		const result = await list(OWNER);
		expect(names(result)).toEqual(["new", "old"]);
		expect(result.page.map((l) => l.actor_name)).toEqual([String(GONE), "Ana"]);
	});

	it("filters by person, by area, and by both", async () => {
		const { write, list } = await setup();
		await write(ANA, skin("ana skin"));
		await write(ANA, { area: "devices", action: "added", target_name: "ana device" });
		await write(OWNER, skin("owner skin"));
		expect(names(await list(OWNER, { actor: ANA }))).toEqual(["ana device", "ana skin"]);
		expect(names(await list(OWNER, { area: "skins" }))).toEqual(["owner skin", "ana skin"]);
		expect(names(await list(OWNER, { actor: ANA, area: "skins" }))).toEqual(["ana skin"]);
	});

	it("goes on from the cursor", async () => {
		const { write, list } = await setup();
		for (const name of ["a", "b", "c"]) await write(ANA, skin(name));
		const first = await list(OWNER, {}, null, 2);
		expect(names(first)).toEqual(["c", "b"]);
		expect(first.isDone).toBe(false);
		expect(names(await list(OWNER, {}, first.continueCursor, 2))).toEqual(["a"]);
	});

	it("is closed to moderators", async () => {
		const { list } = await setup();
		await expect(list(MOD)).rejects.toThrow(denied);
	});

	it("hides a report about the person looking, and still goes on past it", async () => {
		const { write, list, anaPage } = await setup();
		await write(OWNER, skin("older"));
		await write(MOD, {
			area: "reports",
			action: "resolved",
			target_type: "player",
			target_id: anaPage,
			target_name: "Ana",
			player_id: anaPage
		});
		expect(names(await list(OWNER))).toEqual(["Ana", "older"]);
		const first = await list(ANA, {}, null, 1);
		expect(first.page).toEqual([]);
		expect(first.isDone).toBe(false);
		expect(names(await list(ANA, {}, first.continueCursor, 1))).toEqual(["older"]);
	});

	it("says which items still exist", async () => {
		const { t, write, list, device, other } = await setup();
		const line = (target_id: string): ActivityEntry => ({
			area: "devices",
			action: "edited",
			target_type: "device",
			target_id
		});
		await write(ANA, line(device));
		await write(ANA, line(other));
		await t.run((ctx) => ctx.db.patch(other, { deleted_at: 1 }));
		expect((await list(OWNER)).page.map((l) => l.target_live)).toEqual([false, true]);
	});
});

describe("people", () => {
	it("lists each person once, someone off the team included", async () => {
		const { t, write } = await setup();
		await write(ANA, skin("a"));
		await write(GONE, skin("b"));
		await write(ANA, skin("c"));
		expect(await t.query(api.activity.people, { secret, actor_osu_id: OWNER })).toEqual([
			{ osu_id: GONE, name: String(GONE) },
			{ osu_id: ANA, name: "Ana" }
		]);
	});
});

describe("lastEdit and deviceCredits", () => {
	const line = (target_id: string, action: "added" | "edited"): ActivityEntry => ({
		area: "devices",
		action,
		target_type: "device",
		target_id
	});

	it("finds the last edit, not a later link to the device", async () => {
		const { t, write, device, other } = await setup();
		const lastEdit = (id: string) =>
			t.query(api.activity.lastEdit, { secret, actor_osu_id: ANA, id });
		await write(OWNER, line(device, "edited"));
		await write(ANA, line(device, "edited"));
		await write(OWNER, { area: "setups", action: "linked", target_id: device, count: 1 });
		expect(await lastEdit(device)).toEqual({ name: "Ana", at: expect.any(Number) });
		expect(await lastEdit(other)).toBeNull();
	});

	it("names who added and edited a device, for moderators too but not for players", async () => {
		const { t, write, device, other } = await setup();
		const credits = (actor_osu_id: number) =>
			t.query(api.activity.deviceCredits, { secret, actor_osu_id, ids: [device, other] });
		await write(ANA, line(device, "added"));
		await write(OWNER, line(device, "edited"));
		expect(await credits(MOD)).toEqual({
			[device]: { added_by: "Ana", updated_by: String(OWNER) }
		});
		await expect(credits(99)).rejects.toThrow(denied);
		await t.run((ctx) => ctx.db.patch(other, { otd_path: "Wacom/CTL-472" }));
		expect((await credits(MOD))[other]).toEqual({ synced: true });
	});
});
