import { describe, expect, it } from "vitest";
import type { Doc } from "$convex/_generated/dataModel";
import type { DashboardPlayer, Device } from "$lib/types";
import { groupPlayers, linkGroups } from "./setup-link-groups";

const player = (id: string, setup: Doc<"players">["setup"]) =>
	({ _id: id, _creationTime: 0, name: id, osu_id: 1, setup }) as DashboardPlayer;

const device = (id: string, name: string, type: Device["type"] = "tablet") =>
	({ _id: id, _creationTime: 0, name, type }) as Device;

describe("linkGroups", () => {
	it("groups spelling variants of one model", () => {
		const groups = linkGroups(
			[
				player("a", { tablet: { model: "ctl 4100" } }),
				player("b", { tablet: { model: "CTL4100" } })
			],
			[]
		);
		expect(groups).toHaveLength(1);
		expect(groups[0].label).toBe("CTL 4100");
		expect(groups[0].variants.toSorted()).toEqual(["CTL4100", "ctl 4100"]);
		expect(groups[0].cards).toEqual([
			{ player_id: "a", card: "tablet" },
			{ player_id: "b", card: "tablet" }
		]);
		expect(groups[0].allKept).toBe(false);
	});

	it("lists a card whose device was deleted", () => {
		const groups = linkGroups(
			[player("a", { tablet: { model: "huion h420", device_id: "gone" as never } })],
			[device("d1", "Wacom CTL-4100")]
		);
		expect(groups.map((g) => g.cards)).toEqual([[{ player_id: "a", card: "tablet" }]]);
	});

	it("skips linked cards, confident matches and empty models", () => {
		const devices = [device("d1", "Wacom CTL-4100")];
		const groups = linkGroups(
			[
				player("a", { tablet: { model: "x", device_id: "d1" as never } }),
				player("b", { tablet: { model: "wacom ctl4100" } }),
				player("c", { tablet: { model: " - " } })
			],
			devices
		);
		expect(groups).toEqual([]);
	});

	it("keeps a flagged card that matches confidently", () => {
		const groups = linkGroups(
			[player("a", { tablet: { model: "Wacom CTL-4100", link: "manual" } })],
			[device("d1", "Wacom CTL-4100")]
		);
		expect(groups).toHaveLength(1);
		expect(groups[0].allKept).toBe(true);
		expect(groups[0].closest?._id).toBe("d1");
	});

	it("splits ignored cards into their own group", () => {
		const groups = linkGroups(
			[
				player("a", { tablet: { model: "ctl 4100", ignored: true } }),
				player("b", { tablet: { model: "CTL4100" } })
			],
			[]
		);
		const split = groups.map((g) => [g.ignored, g.cards.map((c) => c.player_id)]);
		expect(split).toHaveLength(2);
		expect(split).toContainEqual([null, ["b"]]);
		expect(split).toContainEqual(["cards", ["a"]]);
	});

	it("puts every card of a model ignored forever in one group", () => {
		const groups = linkGroups(
			[
				player("a", { mouse: { model: "chinese mouse", ignored: true } }),
				player("b", { mouse: { model: "Chinese Mouse" } }),
				player("c", { tablet: { model: "chinese mouse" } })
			],
			[],
			[{ type: "mouse", key: "chinesemouse" }]
		);
		expect(groups.map((g) => [g.type, g.ignored, g.cards.length])).toEqual([
			["mouse", "forever", 2],
			["tablet", null, 1]
		]);
	});
});

describe("groupPlayers", () => {
	const ps = ["a", "b", "c", "d", "e"].map((id) => ({ _id: id }));
	const cards = (...ids: string[]) => ids.map((player_id) => ({ player_id }));

	it("shows up to three players in card order and counts the rest", () => {
		const r = groupPlayers(cards("c", "a", "e", "b", "d"), ps);
		expect(r.shown.map((p) => p._id)).toEqual(["c", "a", "e"]);
		expect(r.more).toBe(2);
	});

	it("skips a player that no longer exists and counts each player once", () => {
		const r = groupPlayers(cards("a", "gone", "a", "b"), ps);
		expect(r.shown.map((p) => p._id)).toEqual(["a", "b"]);
		expect(r.more).toBe(0);
	});
});
