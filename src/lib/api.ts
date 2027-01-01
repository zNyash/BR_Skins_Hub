import { t } from "$lib/i18n/t.svelte";
import { expireCopy } from "$lib/kept-copy.svelte";
import { DASHBOARD_LISTS_URL } from "$lib/paths";

/** A failed request: the backend's message, plus the status for callers that treat some apart. */
export class RequestError extends Error {
	constructor(
		message: string,
		readonly status: number
	) {
		super(message);
		this.name = "RequestError";
	}
}

export const errorMessage = (err: unknown, fallback: string) =>
	err instanceof Error ? err.message : fallback;

export async function readErrorMessage(response: Response): Promise<string> {
	const fallback = t("errors.request_failed", { status: String(response.status) });
	const text = (await response.text()).trim();
	if (!text) return fallback;

	try {
		const body: unknown = JSON.parse(text);
		const message =
			body && typeof body === "object" && "message" in body ? body.message : undefined;
		return typeof message === "string" && message ? message : fallback;
	} catch {
		return text;
	}
}

// Staff also edit players on the public site, where nothing reloads the dashboard's lists.
const CHANGES_DASHBOARD_LISTS = /^\/api\/(me\/(skins|page|profile)|players)\b/;

export async function request<T = undefined>(
	path: string,
	options: { method?: string; body?: unknown } = {}
): Promise<T> {
	const method = options.method ?? "GET";
	const response = await fetch(path, {
		method,
		...(options.body !== undefined && {
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify(options.body)
		})
	});

	if (!response.ok) throw new RequestError(await readErrorMessage(response), response.status);
	if (method !== "GET" && CHANGES_DASHBOARD_LISTS.test(path)) void expireCopy(DASHBOARD_LISTS_URL);
	if (response.status === 204) return undefined as T;
	return (await response.json()) as T;
}
