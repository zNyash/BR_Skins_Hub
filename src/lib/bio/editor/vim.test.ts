import { expect, it } from "vitest";
import { vimAction } from "./vim";

it("saves on :w, :q, :wq and :x", () => {
	for (const input of ["w", "q", "wq", "x", "write", "quit"]) expect(vimAction(input)).toBe("save");
});

it("throws the edits away on :q!", () => {
	expect(vimAction("q!")).toBe("discard");
	expect(vimAction("quit!")).toBe("discard");
});
