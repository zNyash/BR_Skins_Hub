// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

const modules = import.meta.glob("./**/*.ts");
// The first test loads every Convex module, which can pass 5s while the whole suite runs.
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OSU_ID = 3;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
});

describe("getUser", () => {
	it("finds a player page made after the user logged in", async () => {
		const t = convexTest(schema, modules);
		await t.mutation(api.auth.upsertUser, { secret, osu_id: OSU_ID, username: "me" });
		const playerId = await t.run((ctx) =>
			ctx.db.insert("players", { name: "me", osu_id: OSU_ID, hue: 120 })
		);

		const user = await t.query(api.auth.getUser, { secret, osu_id: OSU_ID });
		expect(user).toMatchObject({ player_id: playerId, hue: 120 });
	});

	it("drops the page once it's deleted", async () => {
		const t = convexTest(schema, modules);
		await t.run((ctx) =>
			ctx.db.insert("players", { name: "me", osu_id: OSU_ID, deleted_at: 1, deleted_by: 1 })
		);
		await t.mutation(api.auth.upsertUser, { secret, osu_id: OSU_ID, username: "me" });

		const user = await t.query(api.auth.getUser, { secret, osu_id: OSU_ID });
		expect(user).toMatchObject({ player_id: null, hue: null });
	});
});
