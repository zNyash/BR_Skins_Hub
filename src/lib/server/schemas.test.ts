import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { MAX_OSK_BYTES } from "$lib/osk/osk";
import {
	reportBody,
	playerLinks,
	httpUrl,
	oskSize,
	playerSkins,
	setupPatch,
	tabOrder
} from "./schemas";

describe("playerSkins", () => {
	it("rejects duplicate skin ids", () => {
		const body = [
			{ id: "a", hidden: false },
			{ id: "a", hidden: true }
		];
		expect(v.safeParse(playerSkins, body).success).toBe(false);
	});
});

describe("playerLinks", () => {
	it("saves platform URLs as their platform's handle and drops blank rows", () => {
		const links = v.parse(playerLinks, [
			{ type: "custom", value: "twitch.tv/darkopticwolfs2" },
			{ type: "twitch", value: "https://x.com/foo" },
			{ type: "custom", value: "https://anilist.co/user/X/" },
			{ type: "github", value: "  " },
			{ type: "custom", value: "  " }
		]);
		expect(links).toEqual([
			{ type: "twitch", value: "darkopticwolfs2" },
			{ type: "twitter", value: "foo" },
			{ type: "custom", value: "https://anilist.co/user/X/" }
		]);
	});
});

describe("tabOrder", () => {
	it.each([
		[["skins", "skins", "about"]],
		[["skins", "about"]],
		[["skins", "about", "setup", "skins"]],
		[["skins", "about", "nope"]]
	])("rejects %j", (value) => {
		expect(v.safeParse(tabOrder, value).success).toBe(false);
	});
});

describe("setupPatch", () => {
	const parse = (body: unknown) => v.safeParse(setupPatch, body);

	it("trims text and drops empty strings", () => {
		const result = parse({ mouse: { model: "  G Pro  ", dpi: 800 }, pc: { cpu: "  " } });
		expect(result.output).toEqual({ mouse: { model: "G Pro", dpi: 800 }, pc: {} });
	});
	it("keeps a null card so it can be removed", () => {
		expect(parse({ tablet: null }).output).toEqual({ tablet: null });
	});
	it("rejects out-of-range values", () => {
		for (const body of [
			{ keyboard: { actuation: 0 } },
			{ keyboard: { actuation: 4.5 } },
			{ mouse: { dpi: 1.5 } },
			{ in_game: { audio_offset_ms: 1001 } }
		]) {
			const result = parse(body);
			expect(result.success).toBe(false);
			expect(result.issues?.[0].message).toContain("must be");
		}
	});

	it("rejects unknown cards", () => {
		expect(parse({ speakers: {} }).success).toBe(false);
	});
});

describe("setupPatch tablet filters", () => {
	const parse = (tablet: unknown) => v.safeParse(setupPatch, { tablet });
	const filter = {
		path: "VoiDPlugins.Filter.RadialFollowSmoothing",
		settings: [{ property: "OuterRadius", value: "1.5" }]
	};

	it("accepts rotation and filters", () => {
		expect(parse({ rotation: 90, filters: [filter] }).output).toEqual({
			tablet: { rotation: 90, filters: [filter] }
		});
	});
	it("rejects more than 20 filters", () => {
		expect(parse({ filters: Array.from({ length: 21 }, () => filter) }).success).toBe(false);
	});
});

describe("oskSize", () => {
	it("rejects empty, fractional and too-big sizes", () => {
		expect(v.safeParse(oskSize, 0).success).toBe(false);
		expect(v.safeParse(oskSize, 1.5).success).toBe(false);
		const tooBig = v.safeParse(oskSize, MAX_OSK_BYTES + 1);
		expect(tooBig.success).toBe(false);
		expect(tooBig.issues?.[0].message).toBe("must be at most 300 MB");
	});
});

describe("reportBody", () => {
	const ok = { target_type: "skin", target_id: "abc", reason: "broken_download" };

	it("refuses an unknown reason, an unknown target and a note over 500 characters", () => {
		expect(v.safeParse(reportBody, { ...ok, reason: "spam" }).success).toBe(false);
		expect(v.safeParse(reportBody, { ...ok, target_type: "device" }).success).toBe(false);
		expect(v.safeParse(reportBody, { ...ok, note: "x".repeat(501) }).success).toBe(false);
	});
});

describe("httpUrl", () => {
	it.each(["javascript:alert(1)", "data:text/html,<b>x</b>", "ftp://example.com/s.osk"])(
		"refuses %s",
		(url) => {
			expect(v.safeParse(httpUrl, url).success).toBe(false);
		}
	);
});
