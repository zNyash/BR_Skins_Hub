import { describe, expect, it } from "vitest";
import { optimizedSrc, optimizedSrcset } from "./images";

const upload = "https://4z8saciasg.ufs.sh/f/abc?x=1";

describe("optimizedSrc", () => {
	it("sends a known host's image through Vercel's optimizer", () => {
		expect(optimizedSrc(upload, 640, true)).toBe(
			`/_vercel/image?url=${encodeURIComponent(upload)}&w=640&q=75`
		);
	});

	it("keeps the original off Vercel, for other hosts and for bad urls", () => {
		expect(optimizedSrc(upload, 640, false)).toBe(upload);
		expect(optimizedSrc("https://evil.example/a.png", 640, true)).toBe(
			"https://evil.example/a.png"
		);
		expect(optimizedSrc("http://4z8saciasg.ufs.sh/f/abc", 640, true)).toBe(
			"http://4z8saciasg.ufs.sh/f/abc"
		);
		expect(optimizedSrc("blob:abc", 640, true)).toBe("blob:abc");
	});
});

describe("optimizedSrcset", () => {
	it("lists every width", () => {
		const set = optimizedSrcset(upload, true)!;
		expect(set.split(", ").map((part) => part.split(" ")[1])).toEqual(["640w", "1280w", "1920w"]);
	});

	it("is undefined when the image can't be resized", () => {
		expect(optimizedSrcset(upload, false)).toBeUndefined();
		expect(optimizedSrcset("https://other.example/a.png", true)).toBeUndefined();
	});
});
