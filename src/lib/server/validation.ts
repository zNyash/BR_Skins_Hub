import { error } from "@sveltejs/kit";
import * as v from "valibot";
import { tRequest } from "$lib/i18n/server";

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
