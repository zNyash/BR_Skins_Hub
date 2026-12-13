import { describe, expect, it, vi } from "vitest";
import { mergeDictionary } from "./core";
import { tRequest } from "./server";

const request = vi.hoisted(() => ({ event: null as { locals: Partial<App.Locals> } | null }));
vi.mock("$app/server", () => ({
	getRequestEvent: () => {
		if (!request.event) throw new Error("no request");
		return request.event;
	}
}));

describe("tRequest", () => {
	it("uses the request's language", () => {
		request.event = { locals: { locale: "pt", dict: mergeDictionary("pt", []) } };
		expect(tRequest()("errors.skin.not_found")).toBe("Skin não encontrada");
		expect(tRequest()("errors.rate_limited", { seconds: 42 })).toBe(
			"Muitas requisições, tente de novo em 42s"
		);
	});

	it("falls back to English outside a request", () => {
		request.event = null;
		expect(tRequest()("errors.skin.not_found")).toBe("Skin not found");
	});

	it("falls back to English before the language was picked", () => {
		request.event = { locals: {} };
		expect(tRequest()("errors.skin.not_found")).toBe("Skin not found");
	});
});
