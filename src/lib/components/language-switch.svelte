<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { request } from "$lib/api";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { Button } from "@brskins/ui/primitives/button";

	let { class: className }: { class?: string } = $props();

	// Shows the language you'd switch to.
	const other = $derived(locale() === "pt" ? "en" : "pt");
	let busy = $state(false);

	async function switchTo() {
		if (busy) return;
		busy = true;
		try {
			await request("/api/me/locale", { method: "PUT", body: { locale: other } });
			await invalidate("app:locale");
		} catch (e) {
			toast.error((e as Error).message);
		} finally {
			busy = false;
		}
	}
</script>

<Button
	variant="ghost"
	size="sm"
	class={className}
	aria-label={t("lang.switch_label")}
	disabled={busy}
	onclick={switchTo}
>
	{other.toUpperCase()}
</Button>
