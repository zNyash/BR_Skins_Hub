import { describe, expect, it } from "vitest";
import { detectLink, hasBlankLink, linkTarget, normalizeLink, type LinkType } from "./links";

describe("linkTarget", () => {
	it.each([
		["twitter", "foo", "https://x.com/foo", "@foo"],
		["twitter", "@foo", "https://x.com/foo", "@foo"],
		["twitter", "https://twitter.com/foo", "https://x.com/foo", "@foo"],
		["twitter", "https://x.com/foo/", "https://x.com/foo", "@foo"],
		["twitch", "https://www.twitch.tv/foo?x=1", "https://twitch.tv/foo", "foo"],
		["kick", "foo", "https://kick.com/foo", "foo"],
		["kick", "https://www.kick.com/foo", "https://kick.com/foo", "foo"],
		["kick", "https://kick.com/video/abc", "https://kick.com/video/abc", "kick.com"],
		["kick", "https://evil.com/foo", null, "https://evil.com/foo"],
		["youtube", "https://youtube.com/@foo", "https://youtube.com/@foo", "@foo"],
		["youtube", "foo", "https://youtube.com/@foo", "@foo"],
		["github", "https://github.com/foo", "https://github.com/foo", "foo"],
		["discord", "foo", null, "foo"],
		["custom", "https://www.example.com/page", "https://www.example.com/page", "example.com"],
		["custom", "javascript:alert(1)", null, "javascript:alert(1)"],
		["custom", "not a url", null, "not a url"],
		["twitter", "https://evil.com/foo", null, "https://evil.com/foo"],
		["twitter", "javascript:alert(1)", null, "javascript:alert(1)"],
		["github", "", null, ""],
		[
			"youtube",
			"https://www.youtube.com/channel/UCabc123",
			"https://www.youtube.com/channel/UCabc123",
			"UCabc123"
		],
		["youtube", "https://youtube.com/c/Name", "https://youtube.com/c/Name", "Name"],
		["youtube", "https://youtube.com/user/Name", "https://youtube.com/user/Name", "Name"],
		[
			"youtube",
			"https://youtube.com/watch?v=abc",
			"https://youtube.com/watch?v=abc",
			"youtube.com"
		],
		["twitch", "https://twitch.tv/videos/123", "https://twitch.tv/videos/123", "twitch.tv"],
		// Stored without https:// (people paste them like that).
		["twitch", "twitch.tv/foo", "https://twitch.tv/foo", "foo"],
		["twitter", "www.x.com/foo", "https://x.com/foo", "@foo"],
		["custom", "anilist.co/user/X", "https://anilist.co/user/X", "anilist.co"],
		// A Custom row is a site already, so a bare host is enough.
		["custom", "osu.ppy.sh", "https://osu.ppy.sh/", "osu.ppy.sh"]
	])("%s %j", (type, value, href, label) => {
		expect(linkTarget(type as LinkType, value)).toEqual({ href, label });
	});
});

describe("hasBlankLink", () => {
	it("is true when a value is empty or whitespace", () => {
		const links: { type: LinkType; value: string }[] = [{ type: "twitch", value: "  " }];
		expect(hasBlankLink(links)).toBe(true);
	});

	it("is false when every value is filled, or there are no links", () => {
		const links: { type: LinkType; value: string }[] = [{ type: "twitch", value: "foo" }];
		expect(hasBlankLink(links)).toBe(false);
		expect(hasBlankLink([])).toBe(false);
	});
});

describe("detectLink", () => {
	it.each([
		["x.com/VitorNyash_", "twitter", "VitorNyash_"],
		["https://x.com/VitorNyash_", "twitter", "VitorNyash_"],
		["https://www.x.com/VitorNyash_", "twitter", "VitorNyash_"],
		["https://twitter.com/VitorNyash_", "twitter", "VitorNyash_"],
		["mobile.twitter.com/VitorNyash_/", "twitter", "VitorNyash_"],
		["x.com/@VitorNyash_?s=20", "twitter", "VitorNyash_"],
		["twitch.tv/darkopticwolfs2", "twitch", "darkopticwolfs2"],
		["https://m.twitch.tv/foo", "twitch", "foo"],
		["kick.com/foo", "kick", "foo"],
		["https://www.youtube.com/@foo", "youtube", "foo"],
		["github.com/foo", "github", "foo"],
		// Not a profile: the platform is still known, the link stays whole.
		["twitch.tv/videos/123", "twitch", "https://twitch.tv/videos/123"],
		["https://youtube.com/channel/UC1", "youtube", "https://youtube.com/channel/UC1"],
		// Any other site is a custom link.
		["https://anilist.co/user/DARKOPTICWOLF/", "custom", "https://anilist.co/user/DARKOPTICWOLF/"],
		["anilist.co/user/X", "custom", "https://anilist.co/user/X"],
		// Not a handle: the platform's URL stays whole.
		["https://x.com/foo bar", "twitter", "https://x.com/foo%20bar"]
	])("%s → %s %s", (input, type, value) => {
		expect(detectLink(input)).toEqual({ type, value });
	});

	it.each([
		"foo",
		"@foo",
		"vitor.nyash",
		"",
		"  ",
		"not a url",
		"javascript:alert(1)",
		"x.com",
		"x.com/"
	])("leaves %j to the chosen platform", (input) => {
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

	it("keeps a bare handle on the chosen platform, without the @", () => {
		expect(normalizeLink({ type: "youtube", value: "@foo" })).toEqual({
			type: "youtube",
			value: "foo"
		});
		expect(normalizeLink({ type: "custom", value: "foo" })).toEqual({
			type: "custom",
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
