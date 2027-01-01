import { error } from "@sveltejs/kit";
import * as v from "valibot";
import { tRequest } from "$lib/i18n/server";

/** A path or query value; a bad one is a 400 that names it, like a body field. */
export function parseParam<S extends v.GenericSchema>(
	value: unknown,
	schema: S,
	field: string
): v.InferOutput<S> {
	const result = v.safeParse(schema, value);
	if (!result.success) {
		const problem = result.issues[0].message;
		error(400, tRequest()("errors.invalid_field", { field, problem }));
	}
	return result.output;
}

export async function parseBody<S extends v.GenericSchema>(
	request: Request,
	schema: S
): Promise<v.InferOutput<S>> {
	const t = tRequest();
	let body: unknown;
	try {
		body = await request.json();
	} catch {
		error(400, t("errors.bad_json"));
	}

	const result = v.safeParse(schema, body);
	if (!result.success) {
		const [issue] = result.issues;
		const field = v.getDotPath(issue);
		error(
			400,
			field ? t("errors.invalid_field", { field, problem: issue.message }) : issue.message
		);
	}
	return result.output;
}
