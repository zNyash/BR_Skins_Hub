import type { Doc } from "$convex/_generated/dataModel";
import type { Translate } from "$lib/i18n/english";

/** What an inbox message says: approved requests link to the new skin, declined ones carry the reason;
 * sign-up messages link to the new page or the dashboard; handled reports carry staff's note. */
export function messageText(
	m: Doc<"inbox">,
	t: Translate
): { title: string; body?: string; href?: string } {
	if (m.kind === "profile_created") {
		return { title: t("inbox.profile_created"), href: `/player/${m.osu_id}` };
	}
	if (m.kind === "signup_cap_reached") return { title: t("inbox.signup_cap"), href: "/dashboard" };
	if (m.kind === "report_resolved" || m.kind === "report_dismissed") {
		const resolved = m.kind === "report_resolved";
		const title = m.target_name
			? t(resolved ? "inbox.report_resolved" : "inbox.report_dismissed", { name: m.target_name })
			: t(resolved ? "inbox.report_resolved_generic" : "inbox.report_dismissed_generic");
		return m.reason ? { title, body: m.reason } : { title };
	}
	if (m.kind === "skin_request_approved") {
		const title = t("inbox.approved", { skin: m.skin_name ?? "" });
		return m.skin_id ? { title, href: `/skins/${m.skin_id}` } : { title };
	}
	const title = t("inbox.declined", { skin: m.skin_name ?? "" });
	return m.reason ? { title, body: m.reason } : { title };
}
