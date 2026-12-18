<script lang="ts">
	import { toast } from "svelte-sonner";
	import { t } from "$lib/i18n/t.svelte";
	import { invalidateAll } from "$app/navigation";
	import { page } from "$app/state";
	import { request } from "$lib/api";
	import { Card } from "@brskins/ui/card";
	import { Switch } from "@brskins/ui/primitives/switch";
	import { errorMessage } from "../save-profile";

	let saving = $state(false);

	const useMyColor = $derived(page.data.user?.use_my_color ?? true);
	const replaceOthers = $derived(page.data.user?.replace_others ?? false);

	// Saved right away; reloading all data applies it to the site look (and restores it on failure).
	async function save(body: { use_my_color: boolean } | { replace_others: boolean }) {
		saving = true;
		try {
			await request("/api/me/preferences", { method: "PATCH", body });
		} catch (err) {
			toast.error(errorMessage(err, t("profile.prefs.save_failed")));
		}
		await invalidateAll();
		saving = false;
	}
</script>

<Card title={t("profile.prefs.title")} level={2}>
	<div class="flex items-center gap-4">
		<div class="flex flex-1 flex-col gap-1">
			<span id="pref-my-color" class="text-body-strong">{t("profile.prefs.my_color")}</span>
			<span class="text-body text-text-muted">
				{t("profile.prefs.my_color_hint")}
			</span>
		</div>
		<Switch
			aria-labelledby="pref-my-color"
			checked={useMyColor}
			disabled={saving}
			onCheckedChange={(on) => save({ use_my_color: on })}
		/>
	</div>
	<div class="flex items-center gap-4">
		<div class="flex flex-1 flex-col gap-1">
			<span id="pref-replace" class="text-body-strong">{t("profile.prefs.replace_others")}</span>
			<span class="text-body text-text-muted">
				{t("profile.prefs.replace_others_hint")}
			</span>
		</div>
		<Switch
			aria-labelledby="pref-replace"
			checked={replaceOthers}
			disabled={saving || !useMyColor}
			onCheckedChange={(on) => save({ replace_others: on })}
		/>
	</div>
	<p class="text-caption text-text-muted">{t("profile.prefs.saves_at_once")}</p>
</Card>
