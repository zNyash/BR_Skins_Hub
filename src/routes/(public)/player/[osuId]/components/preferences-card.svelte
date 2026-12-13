<script lang="ts">
	import { toast } from "svelte-sonner";
	import { t } from "$lib/i18n/t.svelte";
	import { invalidateAll } from "$app/navigation";
	import { page } from "$app/state";
	import { request } from "$lib/api";
	import { cn } from "@brskins/ui/utils";
	import { Card } from "@brskins/ui/card";
	import { errorMessage } from "../save-profile";

	let saving = $state(false);

	const useMyColor = $derived(page.data.user?.use_my_color ?? true);

	// Saved right away; reloading all data applies it to the site color (and restores it on failure).
	async function toggle() {
		saving = true;
		try {
			await request("/api/me/preferences", {
				method: "PATCH",
				body: { use_my_color: !useMyColor }
			});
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
		<button
			type="button"
			role="switch"
			aria-checked={useMyColor}
			aria-labelledby="pref-my-color"
			disabled={saving}
			class={cn(
				"relative h-7 w-12 shrink-0 rounded-full transition-colors duration-fast focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-color disabled:opacity-60",
				useMyColor ? "bg-accent-color" : "bg-layer-3"
			)}
			onclick={toggle}
		>
			<span
				class={cn(
					"absolute top-1 left-1 size-5 rounded-full bg-text transition-[translate] duration-fast ease-out",
					useMyColor ? "translate-x-5" : "translate-x-0"
				)}
			></span>
		</button>
	</div>
	<p class="text-caption text-text-muted">{t("profile.prefs.saves_at_once")}</p>
</Card>
