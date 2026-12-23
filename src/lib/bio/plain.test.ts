import { describe, expect, it } from "vitest";
import { bioPlainText } from "./plain";

describe("bioPlainText", () => {
	it("keeps only the words", () => {
		expect(bioPlainText("[centre][b]Hi[/b][/centre]\nthere")).toBe("Hi there");
		expect(bioPlainText("un[b]believ[/b]able [img]https://a.b/x.png[/img]")).toBe("unbelievable");
	});
});
