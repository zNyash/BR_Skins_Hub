import { describe, expect, it } from "vitest";
import { activityQuery, parseActivityFilters } from "./activity";

const parse = (query: string) => parseActivityFilters(new URLSearchParams(query));

describe("activity filters", () => {
	it("reads a person and an area", () => {
		expect(parse("person=12&area=skins")).toEqual({ person: 12, area: "skins" });
	});

	it("ignores values that make no sense", () => {
		for (const query of ["", "person=abc&area=nope", "person=-1", "person=1.5", "person="])
			expect(parse(query)).toEqual({});
	});

	it("writes back what it reads", () => {
		expect(activityQuery({})).toBe("");
		expect(parse(activityQuery({ person: 12, area: "team" }))).toEqual({
			person: 12,
			area: "team"
		});
	});
});
