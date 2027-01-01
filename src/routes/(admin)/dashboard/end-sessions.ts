import { toast } from "svelte-sonner";
import { request } from "$lib/api";
import { t } from "$lib/i18n/t.svelte";
import { askConfirm } from "@brskins/ui/confirm-dialog";

/** The Owner's "Log out everywhere" for one person: asks first, then says how it went. */
export async function askToEndSessions(osu_id: number, name: string): Promise<void> {
	const ok = await askConfirm({
		title: t("dashboard.sessions.confirm_title", { name }),
		description: t("dashboard.sessions.confirm_body"),
		confirmLabel: t("dashboard.sessions.end"),
		destructive: true
	});
	if (!ok) return;
	try {
		await request(`/api/sessions/${osu_id}`, { method: "DELETE" });
		toast.success(t("dashboard.sessions.done", { name }));
	} catch (e) {
		toast.error((e as Error).message);
	}
}
