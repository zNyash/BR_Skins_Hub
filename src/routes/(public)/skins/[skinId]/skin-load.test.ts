import { describe, expect, it, vi } from "vitest";
import { getFunctionName } from "convex/server";
import { api } from "$convex/_generated/api";
import { load } from "./+page.server";

const users = Array.from({ length: 10 }, (_, i) => ({
	_id: `p${i}`,
	_creationTime: 1_700_000_000_000,
	osu_id: 1000 + i,
	name: `player ${i}`,
	hue: 200,
	avatar_url: `https://a.ppy.sh/${1000 + i}?1700000000.jpeg`,
	cover_url: `https://assets.ppy.sh/user-profile-covers/${1000 + i}/cover.jpeg`,
	previous_usernames: ["old name"],
	bio: "b".repeat(200),
	description: "d".repeat(2000),
	links: [{ type: "twitch", value: "someone" }],
	setup: {
		tablet: { model: "Wacom CTL-472", area_w: 80, area_h: 45 },
		keyboard: { model: "Wooting 60HE", actuation: 0.4 },
		notes: "n".repeat(500)
	},
	badges: [],
	updated_at: 1_700_000_000_000
}));
const skin = {
	_id: "s1",
	_creationTime: 1,
	name: "skin",
	preview_images: [],
	sources: [{ url: "https://example.com/s.osk", size: 10 }],
	players: users
};

vi.mock("$lib/i18n/server", () => ({ tFor: () => (key: string) => key }));
vi.mock("$lib/server/convex", () => ({ mutateAsServer: vi.fn() }));
vi.mock("$lib/server/counts", () => ({
	downloadCounts: async () => new Map(),
	withDownloads: <S>(s: S) => ({ ...s, download_count: 0 })
}));
type Query = Parameters<typeof getFunctionName>[0];
const cachedQuery = vi.hoisted(() => vi.fn());
vi.mock("$lib/server/cache", () => ({ clearCache: vi.fn(), cachedQuery }));
cachedQuery.mockImplementation(async (fn: Query) => {
	if (getFunctionName(fn) === "skins:get") return skin;
	return getFunctionName(fn) === "skins:downloadsFor" ? 0 : [];
});

const openPage = () =>
	load({
		params: { skinId: "s1" },
		depends: () => {},
		locals: { user: null },
		setHeaders: () => {}
	} as never);

describe("skin page load", () => {
	it("sends only what the page shows of the skin's players", async () => {
		const result = await openPage();

		expect(result.skin.players).toHaveLength(10);
		expect(Object.keys(result.skin.players[0]).sort()).toEqual(["_id", "hue", "name", "osu_id"]);
	});

	it("keeps the author links an hour", async () => {
		await openPage();
		const authorLinks = getFunctionName(api.skins.authorLinks);
		const call = cachedQuery.mock.calls.find(([fn]) => getFunctionName(fn) === authorLinks);
		// No third argument: the cache's own hour.
		expect(call?.slice(1)).toEqual([{}]);
	});
});
