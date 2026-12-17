import { describe, expect, it } from "vitest";
import { detectLink, linkTarget, normalizeLink, type LinkType } from "./links";

describe("linkTarget", () => {
	it.each([
		["twitter", "foo", "https://x.com/foo", "@foo"],
		["twitter", "https://twitter.com/foo", "https://x.com/foo", "@foo"],
		["twitch", "https://www.twitch.tv/foo?x=1", "https://twitch.tv/foo", "foo"],
		["kick", "https://kick.com/video/abc", "https://kick.com/video/abc", "kick.com"],
		["discord", "foo", null, "foo"],
		["custom", "https://www.example.com/page", "https://www.example.com/page", "example.com"],
		["custom", "javascript:alert(1)", null, "javascript:alert(1)"],
		["twitter", "https://evil.com/foo", null, "https://evil.com/foo"],
		[
			"youtube",
			"https://www.youtube.com/channel/UCabc123",
			"https://www.youtube.com/channel/UCabc123",
			"UCabc123"
		],
		// Stored without https:// (people paste them like that).
		["twitch", "twitch.tv/foo", "https://twitch.tv/foo", "foo"],
		// A Custom row is a site already, so a bare host is enough.
		["custom", "osu.ppy.sh", "https://osu.ppy.sh/", "osu.ppy.sh"]
	])("%s %j", (type, value, href, label) => {
		expect(linkTarget(type as LinkType, value)).toEqual({ href, label });
	});
});

describe("detectLink", () => {
	it.each([
		["x.com/VitorNyash_", "twitter", "VitorNyash_"],
		["mobile.twitter.com/VitorNyash_/", "twitter", "VitorNyash_"],
		["x.com/@VitorNyash_?s=20", "twitter", "VitorNyash_"],
		["twitch.tv/darkopticwolfs2", "twitch", "darkopticwolfs2"],
		// Not a profile: the platform is still known, the link stays whole.
		["twitch.tv/videos/123", "twitch", "https://twitch.tv/videos/123"],
		// Any other site is a custom link.
		["https://anilist.co/user/DARKOPTICWOLF/", "custom", "https://anilist.co/user/DARKOPTICWOLF/"],
		// Not a handle: the platform's URL stays whole.
		["https://x.com/foo bar", "twitter", "https://x.com/foo%20bar"]
	])("%s → %s %s", (input, type, value) => {
		expect(detectLink(input)).toEqual({ type, value });
	});

	it.each(["foo", "javascript:alert(1)", "x.com/"])("leaves %j to the chosen platform", (input) => {
		expect(detectLink(input)).toBeNull();
	});
});

describe("normalizeLink", () => {
	it("moves a platform URL to its platform and keeps only the handle", () => {
		expect(normalizeLink({ type: "custom", value: " https://twitch.tv/foo " })).toEqual({
			type: "twitch",
			value: "foo"
		});
		expect(normalizeLink({ type: "twitch", value: "https://x.com/foo" })).toEqual({
			type: "twitter",
			value: "foo"
		});
	});

	it("moves a URL pasted into a Discord row, but never touches a username", () => {
		expect(normalizeLink({ type: "discord", value: "twitch.tv/foo" })).toEqual({
			type: "twitch",
			value: "foo"
		});
		expect(normalizeLink({ type: "discord", value: " Some.Name " })).toEqual({
			type: "discord",
			value: "Some.Name"
		});
	});
});
