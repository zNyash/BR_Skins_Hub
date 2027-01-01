import { describe, expect, it } from "vitest";
import type { Doc, Id } from "$convex/_generated/dataModel";
import type { EditedPlayer } from "$lib/types";
import {
	draftChanged,
	playerPatch,
	playerSkinItems,
	snapshotFromPlayer,
	type PlayerDraft
} from "./player-fields";

const PLAYER_ID = "p1" as Id<"players">;

const player = (fields: Partial<Doc<"players">> = {}) =>
	({ _id: PLAYER_ID, _creationTime: 0, name: "Ana", osu_id: 1, ...fields }) as Doc<"players">;

type Entry = EditedPlayer["skins"][number];
const skin = (id: string, position = 0, hidden = false) =>
	({ skin: { _id: id as Id<"skins">, name: id }, position, hidden }) as Entry;

const draftOf = (p: Doc<"players">, skins: Entry[] = []): PlayerDraft => ({
	player: snapshotFromPlayer(p),
	skins: playerSkinItems(skins)
});

describe("playerSkinItems", () => {
	it("keeps the order and what's hidden", () => {
		const items = playerSkinItems([skin("first"), skin("second", 1, true)]);
		expect(items.map((s) => [s.id, s.hidden, s.skin.name])).toEqual([
			["first", false, "first"],
			["second", true, "second"]
		]);
	});
});

describe("draftChanged", () => {
	it("detects a skin order change", () => {
		const a = [skin("a"), skin("b")];
		const b = [skin("b"), skin("a")];
		expect(draftChanged(draftOf(player(), a), draftOf(player(), b))).toBe(true);
	});
});

describe("playerPatch", () => {
	it("sends only what changed, the skin list included", () => {
		const base = draftOf(player({ tags: ["x"] }), [skin("a")]);
		const draft = structuredClone(base);
		draft.player.name = "Bia";
		draft.player.tags.push("y");
		draft.skins[0].hidden = true;
		expect(playerPatch(draft, base)).toEqual({
			name: "Bia",
			tags: ["x", "y"],
			skins: [{ id: "a", hidden: true }]
		});
	});

	it("leaves the skins out of a bio-only edit, so links made meanwhile stay", () => {
		const base = draftOf(player(), [skin("a")]);
		const draft = structuredClone(base);
		draft.player.bio = "hi";
		expect(playerPatch(draft, base)).toEqual({ bio: "hi" });
	});

	// The kept list can be a minute old, so the editor only trusts the player's own answer.
	it("keeps a skin someone else just linked, which an old list doesn't have", () => {
		const base = draftOf(player(), [skin("a"), skin("b")]);
		const draft = structuredClone(base);
		draft.skins.reverse();
		expect(playerPatch(draft, base).skins).toEqual([
			{ id: "b", hidden: false },
			{ id: "a", hidden: false }
		]);
	});
});
