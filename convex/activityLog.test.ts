// @vitest-environment edge-runtime
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { api } from "./_generated/api";
import schema from "./schema";

// What staff actions write to the activity log, through the real mutations.

const modules = import.meta.glob("./**/*.ts");
vi.setConfig({ testTimeout: 30_000 });
const secret = "test-secret";
const OWNER = 1;
const ANA = 2;
const BRUNO = 3;
const CARLA = 4;
const THEN = 1000;

beforeEach(() => {
	vi.stubEnv("CONVEX_SERVER_SECRET", secret);
	vi.stubEnv("OWNER_OSU_ID", String(OWNER));
	// Some writes schedule a relink; fake timers keep it from running after the test.
	vi.useFakeTimers();
});
afterEach(() => void vi.useRealTimers());

const ana = { secret, actor_osu_id: ANA };
const owner = { secret, actor_osu_id: OWNER };
const SHOTS = { gameplay_1: "https://x/1.png", song_select: "https://x/2.png" };
const LINK = "https://x/skin.osk";

async function setup() {
	const t = convexTest(schema, modules);
	const ids = await t.run(async (ctx) => {
		await ctx.db.insert("roles", { osu_id: ANA, role: "admin", added_by: OWNER });
		const anaPage = await ctx.db.insert("players", { name: "Ana", osu_id: ANA });
		const mouse = { model: "g pro" };
		const bruno = await ctx.db.insert("players", {
			name: "Bruno",
			osu_id: BRUNO,
			updated_at: THEN,
			setup: { mouse }
		});
		const carla = await ctx.db.insert("players", {
			name: "Carla",
			osu_id: CARLA,
			setup: { mouse }
		});
		const skin = await ctx.db.insert("skins", {
			name: "Aristia",
			sources: [{ url: LINK, size: 5 }],
			preview_images: [],
			updated_at: THEN
		});
		const device = await ctx.db.insert("devices", {
			name: "G Pro",
			type: "mouse",
			updated_at: THEN
		});
		const request = await ctx.db.insert("skinRequests", {
			player_id: bruno,
			name: "Rafis",
			download_url: LINK,
			images: SHOTS,
			created_at: THEN
		});
		return { anaPage, bruno, carla, skin, device, request };
	});
	return { t, ...ids };
}
type T = Awaited<ReturnType<typeof setup>>["t"];
const log = (t: T) => t.run((ctx) => ctx.db.query("staffActivity").collect());

const skinSave = { name: "Aristia", sources: [{ url: LINK }], preview_images: [] };

describe("requests and reports", () => {
	it("keeps an approved request as one line, with the skin and the requester", async () => {
		const { t, request, bruno } = await setup();
		const { skin_id } = await t.mutation(api.skinRequests.approve, {
			...ana,
			id: request,
			...skinSave,
			name: "Rafis"
		});
		expect(await log(t)).toEqual([
			expect.objectContaining({
				actor_osu_id: ANA,
				area: "requests",
				action: "approved",
				target_type: "skin",
				target_id: skin_id,
				target_name: "Rafis",
				player_id: bruno,
				player_name: "Bruno"
			})
		]);
	});

	it("keeps a declined request after its row is gone, with the reason", async () => {
		const { t, request } = await setup();
		await t.mutation(api.skinRequests.decline, { ...ana, id: request, reason: " Broken link " });
		expect(await log(t)).toEqual([
			expect.objectContaining({
				area: "requests",
				action: "declined",
				target_name: "Rafis",
				player_name: "Bruno",
				note: "Broken link"
			})
		]);
	});

	it("keeps how a report ended, and its note", async () => {
		const { t, bruno } = await setup();
		const id = await t.run((ctx) =>
			ctx.db.insert("reports", {
				target_type: "player",
				target_id: bruno,
				reason: "wrong_info",
				reporter_osu_id: CARLA,
				status: "open"
			})
		);
		await t.mutation(api.reports.decide, { ...ana, id, status: "dismissed", note: "All good" });
		expect(await log(t)).toEqual([
			expect.objectContaining({
				area: "reports",
				action: "dismissed",
				target_name: "Bruno",
				player_id: bruno,
				note: "All good"
			})
		]);
	});
});

describe("setups", () => {
	it("links several setups as one line, and nothing when they already were", async () => {
		const { t, bruno, carla, device } = await setup();
		const cards = [bruno, carla].map((player_id) => ({ player_id, card: "mouse" as const }));
		const link = () => t.mutation(api.setupLinks.link, { ...ana, device_id: device, cards });
		await link();
		await link();
		expect(await log(t)).toEqual([
			expect.objectContaining({
				area: "setups",
				action: "linked",
				target_id: device,
				target_name: "G Pro",
				count: 2
			})
		]);
	});

	it("keeps ignored and un-ignored cards once each", async () => {
		const { t, bruno, carla } = await setup();
		const cards = [bruno, carla].map((player_id) => ({ player_id, card: "mouse" as const }));
		await t.mutation(api.setupLinks.unignoreCards, { ...ana, cards });
		await t.mutation(api.setupLinks.ignoreCards, { ...ana, cards });
		await t.mutation(api.setupLinks.ignoreCards, { ...ana, cards });
		await t.mutation(api.setupLinks.unignoreCards, { ...ana, cards });
		expect(await log(t)).toEqual([
			expect.objectContaining({ action: "ignored", target_name: "g pro", count: 2 }),
			expect.objectContaining({ action: "unignored", target_name: "g pro", count: 2 })
		]);
	});

	it("keeps a whole ignored model without a count", async () => {
		const { t } = await setup();
		await t.mutation(api.setupLinks.ignoreModel, { ...ana, type: "mouse", model: "no idea" });
		const [row] = await t.run((ctx) => ctx.db.query("ignoredModels").collect());
		await t.mutation(api.setupLinks.unignoreModel, { ...ana, type: "mouse", key: row.key });
		const lines = await log(t);
		expect(lines.map((l) => [l.action, l.target_name])).toEqual([
			["ignored", "NO IDEA"],
			["unignored", "NO IDEA"]
		]);
		expect(lines.every((l) => l.count === undefined)).toBe(true);
	});
});

describe("skins", () => {
	it("keeps what an edit changed, by field", async () => {
		const { t, skin, bruno } = await setup();
		await t.mutation(api.skins.upsert, {
			...ana,
			id: skin,
			...skinSave,
			name: "Aristia 2",
			tags: ["hd"],
			player_ids: [bruno]
		});
		expect(await log(t)).toEqual([
			expect.objectContaining({
				area: "skins",
				action: "edited",
				target_id: skin,
				target_name: "Aristia 2",
				fields: ["name", "tags", "players"]
			})
		]);
	});

	it("writes nothing for an untouched save, and keeps the date", async () => {
		const { t, skin } = await setup();
		await t.mutation(api.skins.upsert, { ...ana, id: skin, ...skinSave, tags: [], player_ids: [] });
		expect(await log(t)).toEqual([]);
		expect(await t.run((ctx) => ctx.db.get(skin))).toMatchObject({ updated_at: THEN });
	});

	it("doesn't see an edit in an old skin that still has the single link", async () => {
		const { t } = await setup();
		const old = await t.run((ctx) =>
			ctx.db.insert("skins", { name: "Aristia", download_url: LINK, preview_images: [] })
		);
		await t.mutation(api.skins.upsert, { ...ana, id: old, ...skinSave });
		expect(await log(t)).toEqual([]);
	});

	it("still saves new image hashes, which aren't an edit", async () => {
		const { t, skin } = await setup();
		await t.run((ctx) => ctx.db.patch(skin, { preview_images: ["https://x/1.png"] }));
		await t.mutation(api.skins.upsert, {
			...ana,
			id: skin,
			...skinSave,
			preview_images: ["https://x/1.png"],
			preview_hashes: ["abc"]
		});
		expect(await log(t)).toEqual([]);
		expect(await t.run((ctx) => ctx.db.get(skin))).toMatchObject({
			preview_hashes: ["abc"],
			updated_at: THEN
		});
	});

	it("keeps adding, deleting, restoring and deleting for good", async () => {
		const { t } = await setup();
		const id = await t.mutation(api.skins.upsert, { ...ana, ...skinSave, name: "New" });
		await t.mutation(api.skins.remove, { ...ana, id });
		await t.mutation(api.deleted.restore, { ...owner, table: "skins", id });
		await t.mutation(api.skins.remove, { ...ana, id });
		await t.mutation(api.deleted.purge, { ...owner, table: "skins", id });
		const lines = await log(t);
		expect(lines.map((l) => [l.actor_osu_id, l.action])).toEqual([
			[ANA, "added"],
			[ANA, "deleted"],
			[OWNER, "restored"],
			[ANA, "deleted"],
			[OWNER, "purged"]
		]);
		expect(lines.every((l) => l.target_name === "New" && l.target_id === id)).toBe(true);
	});
});

describe("devices", () => {
	it("keeps an edit's fields, and nothing for an untouched save", async () => {
		const { t, device } = await setup();
		const save = (name: string, colors?: { name: string }[]) =>
			t.mutation(api.devices.upsert, { ...ana, id: device, type: "mouse", name, colors });
		await save("G Pro");
		expect(await log(t)).toEqual([]);
		expect(await t.run((ctx) => ctx.db.get(device))).toMatchObject({ updated_at: THEN });
		await save("G Pro X", [{ name: "Black" }]);
		expect(await log(t)).toEqual([
			expect.objectContaining({
				area: "devices",
				action: "edited",
				target_name: "G Pro X",
				fields: ["name", "colors"]
			})
		]);
	});

	it("sees a removed photo as an edit", async () => {
		const { t } = await setup();
		const id = await t.run((ctx) =>
			ctx.db.insert("devices", { name: "XL2546", type: "monitor", image_url: "https://x/m.png" })
		);
		await t.mutation(api.devices.upsert, { ...ana, id, type: "monitor", name: "XL2546" });
		expect(await log(t)).toEqual([expect.objectContaining({ fields: ["image_url"] })]);
		expect((await t.run((ctx) => ctx.db.get(id)))?.image_url).toBeUndefined();
	});

	it("keeps adding and deleting", async () => {
		const { t } = await setup();
		const id = await t.mutation(api.devices.upsert, { ...ana, type: "mouse", name: "Viper" });
		await t.mutation(api.devices.remove, { ...ana, id });
		expect((await log(t)).map((l) => [l.area, l.action, l.target_name])).toEqual([
			["devices", "added", "Viper"],
			["devices", "deleted", "Viper"]
		]);
	});
});

describe("players", () => {
	it("keeps an edit's fields, and nothing for an untouched save", async () => {
		const { t, bruno, skin } = await setup();
		const save = { ...ana, id: bruno, name: "Bruno", tags: [], description: "", hue: null };
		await t.mutation(api.players.update, { ...save, skins: [] });
		expect(await log(t)).toEqual([]);
		expect(await t.run((ctx) => ctx.db.get(bruno))).toMatchObject({ updated_at: THEN });
		const withSkin = { ...save, hue: 200, skins: [{ id: skin, hidden: false }] };
		await t.mutation(api.players.update, withSkin);
		await t.mutation(api.players.update, withSkin);
		expect(await log(t)).toEqual([
			expect.objectContaining({
				area: "players",
				action: "edited",
				target_name: "Bruno",
				player_id: bruno,
				fields: ["hue", "skins"]
			})
		]);
	});

	it("leaves the skins alone when a save has no skin list", async () => {
		const { t, bruno, skin } = await setup();
		const other = await t.run(async (ctx) => {
			const second = await ctx.db.insert("skins", { name: "B", preview_images: [] });
			await ctx.db.insert("playerSkins", { player_id: bruno, skin_id: skin, position: 1 });
			await ctx.db.insert("playerSkins", {
				player_id: bruno,
				skin_id: second,
				position: 0,
				hidden: true
			});
			return second;
		});
		const links = () => t.run((ctx) => ctx.db.query("playerSkins").collect());
		const before = await links();

		await t.mutation(api.players.update, { ...ana, id: bruno, bio: "hi" });

		expect(await links()).toEqual(before);
		expect(before.map((l) => l.skin_id)).toEqual([skin, other]);
		expect(await log(t)).toEqual([expect.objectContaining({ fields: ["bio"] })]);
	});

	it("keeps setup, skin and theme changes staff make on someone's page", async () => {
		const { t, bruno, skin } = await setup();
		await t.run((ctx) => ctx.db.insert("playerSkins", { player_id: bruno, skin_id: skin }));
		const flag = { ...ana, id: bruno, skin_id: skin, main: true };
		const theme = { ...ana, player_id: bruno, theme: "{}", hue: null, copyable: false };
		await t.mutation(api.players.updateSetup, { ...ana, id: bruno, mouse: { model: "viper" } });
		await t.mutation(api.players.updateSkin, flag);
		await t.mutation(api.players.updateSkin, flag);
		await t.mutation(api.themes.saveFor, theme);
		await t.mutation(api.themes.saveFor, theme);
		await t.mutation(api.themes.removeFor, { ...ana, player_id: bruno });
		await t.mutation(api.themes.removeFor, { ...ana, player_id: bruno });
		expect((await log(t)).map((l) => [l.action, l.fields])).toEqual([
			["edited", ["setup"]],
			["edited", ["skins"]],
			["theme_edited", undefined],
			["theme_removed", undefined]
		]);
	});

	it("writes nothing when staff edit their own page", async () => {
		const { t, anaPage } = await setup();
		await t.mutation(api.players.update, { ...ana, id: anaPage, bio: "hi", skins: [] });
		await t.mutation(api.players.updateSetup, { ...ana, id: anaPage, mouse: { model: "viper" } });
		const theme = { theme: "{}", hue: null, copyable: false };
		await t.mutation(api.themes.saveFor, { ...ana, player_id: anaPage, ...theme });
		expect(await log(t)).toEqual([]);
	});

	it("keeps a player staff added, not one made by a login or a sync", async () => {
		const { t } = await setup();
		const profile = { secret, name: "New", previous_usernames: [], only_if_exists: false };
		await t.mutation(api.players.syncFromOsu, { ...profile, osu_id: 50 });
		await t.mutation(api.players.syncFromOsu, { ...profile, osu_id: 51, added_by: ANA });
		await t.mutation(api.players.syncFromOsu, { ...profile, osu_id: 51, added_by: ANA });
		expect(await log(t)).toEqual([
			expect.objectContaining({ actor_osu_id: ANA, area: "players", action: "added" })
		]);
	});

	it("drops a player's name from every line once they're deleted for good", async () => {
		const { t, bruno, request } = await setup();
		await t.mutation(api.skinRequests.decline, { ...ana, id: request });
		await t.mutation(api.players.update, { ...ana, id: bruno, bio: "x", skins: [] });
		await t.mutation(api.players.remove, { ...ana, id: bruno });
		await t.mutation(api.deleted.purge, { ...owner, table: "players", id: bruno });
		const lines = await log(t);
		expect(lines.map((l) => l.action)).toEqual(["declined", "edited", "deleted", "purged"]);
		expect(JSON.stringify(lines)).not.toContain("Bruno");
		// The declined skin's own name stays.
		expect(lines[0].target_name).toBe("Rafis");
	});

	it("drops it when the 60-day purge deletes the page too", async () => {
		const { t, bruno } = await setup();
		await t.mutation(api.players.update, { ...ana, id: bruno, bio: "x", skins: [] });
		await t.run((ctx) => ctx.db.patch(bruno, { deleted_at: THEN, deleted_self: true }));
		await t.mutation(api.deleted.purgeExpiredSelfDeleted, { secret });
		expect(JSON.stringify(await log(t))).not.toContain("Bruno");
		expect(await log(t)).toHaveLength(1);
	});
});

describe("team", () => {
	it("keeps given, changed and removed roles, and nothing when the role stays", async () => {
		const { t, bruno } = await setup();
		const set = (role: "admin" | "moderator") =>
			t.mutation(api.roles.setRole, { ...owner, osu_id: BRUNO, role });
		await set("moderator");
		await set("moderator");
		await set("admin");
		await t.mutation(api.roles.removeRole, { ...owner, osu_id: BRUNO });
		const lines = await log(t);
		expect(lines.map((l) => [l.action, l.role])).toEqual([
			["role_given", "moderator"],
			["role_changed", "admin"],
			["role_removed", "admin"]
		]);
		expect(lines.every((l) => l.target_id === bruno && l.target_name === "Bruno")).toBe(true);
	});
});

describe("sessions", () => {
	it("keeps who logged someone out, once, and nothing when nobody was logged in", async () => {
		const { t, bruno } = await setup();
		await t.run((ctx) => ctx.db.insert("sessions", { osu_id: BRUNO, last_used_at: 1 }));
		const end = () => t.mutation(api.sessions.endAllOf, { ...owner, osu_id: BRUNO });
		await end();
		await end();
		const lines = await log(t);
		expect(lines).toHaveLength(1);
		expect(lines[0]).toMatchObject({ action: "sessions_ended", target_id: bruno });
	});
});

describe("every staff write", () => {
	/** Left out on purpose; the spec says why. */
	const NOT_LOGGED = [
		"devices.requestSync",
		"roadmap.create",
		"roadmap.group",
		"roadmap.move",
		"roadmap.remove",
		"roadmap.ungroup",
		"roadmap.update",
		"siteSettings.setSignups",
		"translations.markSent",
		"translations.reset",
		"translations.restore",
		"translations.save"
	];

	it("writes a line, or is left out on purpose", () => {
		const sources = import.meta.glob("./*.ts", { query: "?raw", import: "default", eager: true });
		const silent: string[] = [];
		for (const [path, source] of Object.entries(sources as Record<string, string>)) {
			if (path.includes(".test.")) continue;
			for (const part of source.split(/^export const /m).slice(1)) {
				const name = `${path.slice(2, -3)}.${part.match(/^\w+/)![0]}`;
				// Players use these on their own page, and staff on anyone's.
				const shared = /= serverMutation\(/.test(part) && part.includes("assertMayEditPlayer(");
				if (!/^\w+\s*=\s*staffMutation\(/.test(part) && !shared) continue;
				if (!/\b(logActivity|logPlayerEdit)\(/.test(part)) silent.push(name);
			}
		}
		expect(silent.sort()).toEqual(NOT_LOGGED);
	});
});
