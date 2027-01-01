import { describe, expect, it } from "vitest";
import { readClient } from "./client-info";

const from = (headers: Record<string, string>) => readClient(new Headers(headers));

const WEBKIT = "AppleWebKit/537.36 (KHTML, like Gecko)";
const IOS = "AppleWebKit/605.1.15 (KHTML, like Gecko)";
const WINDOWS = "Mozilla/5.0 (Windows NT 10.0; Win64; x64)";
const IPHONE = "Mozilla/5.0 (iPhone; CPU iPhone OS 17_5 like Mac OS X)";

describe("readClient", () => {
	it.each([
		["Chrome", "Windows", `${WINDOWS} ${WEBKIT} Chrome/131.0.0.0 Safari/537.36`],
		["Edge", "Windows", `${WINDOWS} ${WEBKIT} Chrome/131.0.0.0 Safari/537.36 Edg/131.0.0.0`],
		["Opera", "Windows", `${WINDOWS} ${WEBKIT} Chrome/131.0.0.0 Safari/537.36 OPR/116.0.0.0`],
		["Firefox", "Linux", "Mozilla/5.0 (X11; Linux x86_64; rv:133.0) Gecko/20100101 Firefox/133.0"],
		[
			"Safari",
			"macOS",
			`Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) ${IOS} Version/18.1 Safari/605.1.15`
		],
		[
			"Chrome",
			"Android",
			`Mozilla/5.0 (Linux; Android 10; K) ${WEBKIT} Chrome/131.0.0.0 Mobile Safari/537.36`
		],
		[
			"Samsung Internet",
			"Android",
			`Mozilla/5.0 (Linux; Android 10; K) ${WEBKIT} SamsungBrowser/27.0 Chrome/125.0.0.0 Mobile Safari/537.36`
		],
		["Safari", "iPhone", `${IPHONE} ${IOS} Version/17.5 Mobile/15E148 Safari/604.1`],
		["Chrome", "iPhone", `${IPHONE} ${IOS} CriOS/131.0.6778.73 Mobile/15E148 Safari/604.1`],
		["Firefox", "iPhone", `${IPHONE} ${IOS} FxiOS/133.0 Mobile/15E148 Safari/605.1.15`],
		[
			"Safari",
			"iPad",
			`Mozilla/5.0 (iPad; CPU OS 17_5 like Mac OS X) ${IOS} Version/17.5 Mobile/15E148 Safari/604.1`
		]
	])("reads %s on %s", (browser, os, userAgent) => {
		expect(from({ "user-agent": userAgent })).toEqual({ browser, os });
	});

	it("knows nothing about an unknown user agent, or none", () => {
		expect(from({ "user-agent": "curl/8.0" })).toEqual({});
		expect(from({})).toEqual({});
	});

	it("reads the place from Vercel's headers", () => {
		expect(from({ "x-vercel-ip-city": "S%C3%A3o%20Paulo", "x-vercel-ip-country": "BR" })).toEqual({
			city: "São Paulo",
			country: "BR"
		});
	});

	it("leaves out a city with broken encoding", () => {
		expect(from({ "x-vercel-ip-city": "%E0%A4%A", "x-vercel-ip-country": "BR" })).toEqual({
			country: "BR"
		});
	});

	it("cuts a city at 100 characters", () => {
		expect(from({ "x-vercel-ip-city": "a".repeat(100) }).city).toHaveLength(100);
		expect(from({ "x-vercel-ip-city": "a".repeat(500) }).city).toHaveLength(100);
	});
});
