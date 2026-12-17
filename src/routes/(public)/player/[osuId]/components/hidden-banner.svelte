<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidateAll } from "$app/navigation";
	import { request } from "$lib/api";
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";

	// Only the page's own player ever sees a hidden page, so this is always theirs to undo.
	let busy = $state(false);

	async function show() {
		busy = true;
		try {
			await request("/api/me/page", { method: "POST", body: { disabled: false } });
			await invalidateAll();
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			busy = false;
		}
	}
</script>

<div
	role="status"
	class="flex w-full max-w-6xl flex-wrap items-center gap-3 rounded-lg bg-layer-2 p-3 max-sm:mx-4 max-sm:w-auto"
>
	<Icon name="eye-off" class="text-text-muted" />
	<p class="min-w-0 flex-1 text-body">{t("profile.page.hidden_banner")}</p>
	<Button size="sm" disabled={busy} onclick={show}>{t("profile.page.show")}</Button>
</div>
