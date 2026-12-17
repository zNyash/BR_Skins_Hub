import { describe, expect, it } from "vitest";
import { mergeSources, sourceName, sourcesOf } from "./sources";

describe("sourcesOf", () => {
	it("reads the sources list", () => {
		const sources = [{ url: "https://a", size: 1 }, { url: "https://b" }];
		expect(sourcesOf({ sources })).toEqual(sources);
	});

	it("falls back to the old single link, with its size when known", () => {
		expect(sourcesOf({ download_url: "https://a", download_size: 5 })).toEqual([
			{ url: "https://a", size: 5 }
		]);
		expect(sourcesOf({ download_url: "https://a" })).toStrictEqual([{ url: "https://a" }]);
	});
});

describe("mergeSources", () => {
	it("keeps each source's size through a reorder", () => {
		const current = [
			{ url: "https://a", size: 1 },
			{ url: "https://b", size: 2 }
		];
		expect(mergeSources([{ url: "https://b" }, { url: "https://a" }], current)).toEqual([
			{ url: "https://b", size: 2 },
			{ url: "https://a", size: 1 }
		]);
	});

	it("drops the size of a link that changed", () => {
		expect(mergeSources([{ url: "https://c" }], [{ url: "https://a", size: 1 }])).toStrictEqual([
			{ url: "https://c" }
		]);
	});

	it("makes Drive share links direct, matching the stored direct form", () => {
		const direct = "https://drive.google.com/uc?export=download&id=X";
		expect(
			mergeSources([{ url: "https://drive.google.com/file/d/X/view" }], [{ url: direct, size: 9 }])
		).toEqual([{ url: direct, size: 9 }]);
	});
});

describe("mergeSources duplicates", () => {
	it("keeps only the first of two links to the same file", () => {
		const direct = "https://drive.google.com/uc?export=download&id=X";
		expect(
			mergeSources(
				[
					{ url: "https://drive.google.com/file/d/X/view" },
					{ url: "https://m.test/a" },
					{ url: direct },
					{ url: "https://m.test/a" }
				],
				[]
			)
		).toEqual([{ url: direct }, { url: "https://m.test/a" }]);
	});
});

describe("sourceName", () => {
	it("names the hosts skins are usually on", () => {
		expect(sourceName("https://drive.google.com/uc?export=download&id=1")).toBe("Google Drive");
		expect(sourceName("https://drive.usercontent.google.com/download?id=1")).toBe("Google Drive");
		expect(sourceName("https://www.mediafire.com/file/x/y.osk/file")).toBe("MediaFire");
		expect(sourceName("https://download1234.mediafire.com/x/y.osk")).toBe("MediaFire");
		expect(sourceName("https://cdn.discordapp.com/a.osk")).toBe("Discord");
	});

	it("uses the domain for any other host", () => {
		expect(sourceName("https://www.example.org/x")).toBe("example.org");
		expect(sourceName("not a url")).toBe("not a url");
	});
});
