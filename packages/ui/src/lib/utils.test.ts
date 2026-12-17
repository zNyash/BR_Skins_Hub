import { describe, expect, it } from "vitest";
import { cn } from "./utils";
import { buttonVariants } from "@brskins/ui/primitives/button";

describe("cn", () => {
	it("cn keeps a type utility next to a text color", () => {
		const out = cn("text-body-strong", "text-accent-color");
		expect(out).toContain("text-body-strong");
		expect(out).toContain("text-accent-color");
	});

	it("cn lets shadow-none override the custom shadow-float", () => {
		expect(cn("shadow-float", "shadow-none")).toBe("shadow-none");
	});

	it("cn lets a numeric duration override duration-fast", () => {
		expect(cn("duration-fast", "duration-200")).toBe("duration-200");
	});

	it("buttonVariants keeps the type style with the variant color", () => {
		const out = buttonVariants({ variant: "default" });
		expect(out).toContain("text-body-strong");
		expect(out).toContain("text-on-accent");
	});
});
