import { describe, expect, it } from "vitest";
import type { Id } from "$convex/_generated/dataModel";
import type { SkinWithPlayers } from "$lib/types";
import type { ImageItem } from "../../skin-images";
import {
	draftChanged,
	draftError,
	skinBody,
	snapshotFromSkin,
	type SkinDraft
} from "./skin-fields";

const rel = (id: string) => ({ _id: id as Id<"players"> }) as SkinWithPlayers["players"][number];

const skin = (fields: Partial<SkinWithPlayers> = {}) =>
	({
		_id: "s1" as Id<"skins">,
		_creationTime: 0,
		name: "Cool",
		sources: [{ url: "https://example.com/cool.osk" }],
		preview_images: ["https://img/a", "https://img/b"],
		players: [rel("p1"), rel("p2")],
		...fields
	}) as SkinWithPlayers;

const file = (name: string): ImageItem => ({
	id: `blob:${name}`,
	kind: "file",
	file: new File([], name),
	preview: `blob:${name}`
});

const edit = (fn: (d: SkinDraft) => void) => {
	const d = snapshotFromSkin(skin());
	fn(d);
	return d;
};

describe("draftChanged", () => {
	const base = snapshotFromSkin(skin());
	const changed = (fn: (d: SkinDraft) => void) => draftChanged(edit(fn), base);

	it("sees reordered, removed and added images", () => {
		expect(changed((d) => d.images.reverse())).toBe(true);
		expect(changed((d) => d.images.pop())).toBe(true);
		expect(changed((d) => d.images.push(file("new")))).toBe(true);
	});

	it("sees reordered download links", () => {
		const two = snapshotFromSkin(skin({ sources: [{ url: "https://a" }, { url: "https://b" }] }));
		const swapped = structuredClone(two);
		swapped.skin.sources.reverse();
		expect(draftChanged(swapped, two)).toBe(true);
	});

	it("ignores the order of players but sees who is assigned", () => {
		expect(changed((d) => d.player_ids.reverse())).toBe(false);
		expect(changed((d) => d.player_ids.pop())).toBe(true);
	});
});

describe("draftError", () => {
	it("needs every filled-in download link to be valid", () => {
		expect(draftError(edit((d) => (d.skin.sources = ["not a url"])))).toBe(
			"Enter a valid download link."
		);
		expect(draftError(edit((d) => (d.skin.sources = ["https://a.test", "nope"])))).toBe(
			"Enter a valid download link."
		);
	});

	it("ignores blank rows, but needs at least one link", () => {
		expect(draftError(edit((d) => (d.skin.sources = ["", "https://a.test"])))).toBeNull();
		expect(draftError(edit((d) => (d.skin.sources = [""])))).toBe(
			draftError(edit((d) => (d.skin.sources = [])))
		);
		expect(draftError(edit((d) => (d.skin.sources = [])))).not.toBeNull();
	});
});

describe("download link limit", () => {
	const draftWith = (count: number, osk: File | null) =>
		edit((d) => {
			d.skin.sources = [...Array.from({ length: count }, (_, i) => `https://a.test/${i}`), ""];
			d.osk = osk;
		});
	const osk = new File(["x"], "a.osk");

	it("counts a pending .osk as one more link, before it uploads", () => {
		expect(draftError(draftWith(9, osk))).toBeNull();
		expect(draftError(draftWith(10, null))).toBeNull();
		expect(draftError(draftWith(10, osk))).toBe("A skin needs 1 to 10 download links");
	});
});

describe("skinBody", () => {
	it("trims the text fields and sends images and players", () => {
		const d = edit((d) => {
			d.skin.name = " Cool ";
			d.skin.author = " me ";
			d.skin.sources = [" https://example.com/x ", "", "https://b.test"];
			d.skin.tags = ["hd"];
		});
		expect(skinBody(d, snapshotFromSkin(skin({ players: [] })), ["https://img/z"])).toEqual({
			name: "Cool",
			author: "me",
			sources: [{ url: "https://example.com/x" }, { url: "https://b.test" }],
			tags: ["hd"],
			preview_images: ["https://img/z"],
			preview_hashes: [""],
			player_ids: ["p1", "p2"]
		});
	});

	it("sends each image's hash in the images' order", () => {
		const d = snapshotFromSkin(
			skin({ preview_images: ["https://img/a", "https://img/b"], preview_hashes: ["ha", ""] })
		);
		d.images.reverse();
		const body = skinBody(d, d, ["https://img/b", "https://img/a"]);
		expect(body.preview_hashes).toEqual(["", "ha"]);
	});
});

describe("skinBody players", () => {
	it("leaves them out unless the assignment changed, so a player who added it meanwhile stays", () => {
		const base = snapshotFromSkin(skin());
		const renamed = edit((d) => {
			d.skin.name = "Cooler";
			d.player_ids.reverse();
		});
		expect(skinBody(renamed, base, [])).not.toHaveProperty("player_ids");
		const removed = edit((d) => d.player_ids.pop());
		expect(skinBody(removed, base, []).player_ids).toEqual(["p1"]);
	});
});

describe("pending .osk", () => {
	const osk = new File(["x"], "a.osk");

	it("a pending .osk makes the draft changed", () => {
		const base = snapshotFromSkin(skin());
		expect(
			draftChanged(
				edit((d) => (d.osk = osk)),
				base
			)
		).toBe(true);
	});

	it("a pending .osk makes an invalid download link savable", () => {
		const d = edit((d) => {
			d.osk = osk;
			d.skin.sources = [""];
		});
		expect(draftError(d)).toBeNull();
	});
});

describe("extras link", () => {
	it("is sent trimmed when filled in, and left out when blank", () => {
		const filled = edit((d) => (d.skin.extras = " https://e.test "));
		expect(skinBody(filled, filled, []).extras).toEqual({ url: "https://e.test" });
		expect(
			skinBody(
				edit((d) => (d.skin.extras = "  ")),
				snapshotFromSkin(skin()),
				[]
			).extras
		).toBeUndefined();
	});

	it("blocks saving when it isn't a link", () => {
		expect(draftError(edit((d) => (d.skin.extras = "nope")))).toBe("Enter a valid extras link.");
	});
});
