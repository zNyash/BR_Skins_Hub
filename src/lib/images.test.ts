import { describe, expect, it } from "vitest";
import { optimizedSrc } from "./images";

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
