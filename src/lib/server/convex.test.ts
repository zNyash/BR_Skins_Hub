import { afterEach, describe, expect, it, vi } from "vitest";
import { isHttpError } from "@sveltejs/kit";
import { ConvexError } from "convex/values";
import { api } from "$convex/_generated/api";
import { mutateAsServer, rethrowAsHttpError } from "./convex";

function thrownBy(fn: () => void) {
	try {
		fn();
	} catch (e) {
		return e;
	}
	throw new Error("expected the function to throw");
}

describe("rethrowAsHttpError", () => {
	// Outside a request the text is English.
	it("turns a ConvexError with status and key into a SvelteKit error with the text", () => {
		const e = thrownBy(() =>
			rethrowAsHttpError(new ConvexError({ status: 404, key: "errors.skin.not_found" }))
		);
		expect(isHttpError(e)).toBe(true);
		if (!isHttpError(e)) return;
		expect(e.status).toBe(404);
		expect(e.body.message).toBe("Skin not found");
	});

	it("rethrows other errors unchanged", () => {
		const original = new Error("boom");
		expect(thrownBy(() => rethrowAsHttpError(original))).toBe(original);
	});
});

describe("mutateAsServer", () => {
	afterEach(() => vi.unstubAllGlobals());

	it("doesn't wait for another mutation to finish before sending its own", async () => {
		const answers: (() => void)[] = [];
		vi.stubGlobal(
			"fetch",
			() =>
				new Promise<Response>((resolve) => {
					answers.push(() =>
						resolve(Response.json({ status: "success", value: null, logLines: [] }))
					);
				})
		);

		const first = mutateAsServer(api.sessions.end, { session_id: "a" });
		const second = mutateAsServer(api.sessions.end, { session_id: "b" });
		await vi.waitFor(() => expect(answers).toHaveLength(2));

		for (const answer of answers) answer();
		await Promise.all([first, second]);
	});
});
