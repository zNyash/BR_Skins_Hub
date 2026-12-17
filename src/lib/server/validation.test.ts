import { afterEach, describe, expect, it, vi } from "vitest";
import { isHttpError } from "@sveltejs/kit";
import * as v from "valibot";
import { httpUrl, tags } from "./schemas";
import { parseBody } from "./validation";

// Outside a request the messages are English; a test can put the request in Portuguese.
const request = vi.hoisted(() => ({ event: null as { locals: Partial<App.Locals> } | null }));
vi.mock("$app/server", () => ({
	getRequestEvent: () => {
		if (!request.event) throw new Error("no request");
		return request.event;
	}
}));

const post = (body: string) => new Request("http://localhost", { method: "POST", body });

async function rejection(promise: Promise<unknown>) {
	try {
		await promise;
	} catch (e) {
		if (isHttpError(e)) return { status: e.status, message: e.body.message };
		throw e;
	}
	throw new Error("expected parseBody to reject");
}

describe("parseBody", () => {
	afterEach(() => (request.event = null));

	it("rejects a body that isn't JSON", async () => {
		expect(await rejection(parseBody(post("{"), v.object({})))).toEqual({
			status: 400,
			message: "Request body must be valid JSON"
		});
	});

	it("reports the first problem with the field name", async () => {
		const schema = v.object({ download_url: httpUrl });
		expect(await rejection(parseBody(post('{"download_url":"nope"}'), schema))).toEqual({
			status: 400,
			message: "download_url must be a valid URL"
		});
	});
});

describe("tags", () => {
	it("normalizes and dedupes", async () => {
		const body = await parseBody(post('{"tags":[" Foo  Bar ","foo bar",""]}'), v.object({ tags }));
		expect(body).toEqual({ tags: ["foo bar"] });
	});
});
