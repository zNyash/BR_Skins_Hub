import { describe, expect, it } from "vitest";
import { fixState, type Fix } from "./fix-state";

const dicts = { en: { "a.b": { text: "Players" } }, pt: { "a.b": "Jogadores" } };
const fix = (over: Partial<Fix> = {}): Fix => ({
	key: "a.b",
	locale: "pt",
	text: "Players BR",
	base_en: "Players",
	base_pt: "Jogadores",
	...over
});
const repoPt = (text: string) => ({ ...dicts, pt: { "a.b": text } });

describe("fixState", () => {
	it("waits until the repo has its text", () => {
		expect(fixState(fix(), dicts)).toBe("waiting");
		expect(fixState(fix(), repoPt("Players BR"))).toBe("live");
	});

	it("is out of date when either language of the repo changed since it was made", () => {
		expect(fixState(fix({ base_en: "Old" }), dicts)).toBe("out_of_date");
		expect(fixState(fix({ base_pt: "Antigo" }), dicts)).toBe("out_of_date");
	});

	it("still waits after being sent, as long as the repo line is the one it was based on", () => {
		expect(fixState(fix({ sent_text: "Players BR" }), dicts)).toBe("waiting");
	});

	it("gives way to a repo line that changed after it was sent", () => {
		expect(fixState(fix({ sent_text: "Players BR" }), repoPt("Gente"))).toBe("live");
	});

	it("doesn't count as sent once edited again", () => {
		expect(fixState(fix({ sent_text: "Older fix" }), repoPt("Gente"))).toBe("out_of_date");
	});

	it("is unused when the site no longer has the line", () => {
		expect(fixState(fix({ key: "gone.key" }), dicts)).toBe("unused");
	});
});
