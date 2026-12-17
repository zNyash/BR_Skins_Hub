<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { request } from "$lib/api";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import IFlagBr from "$comp/icons/i-flag-br.svelte";
	import IFlagUs from "$comp/icons/i-flag-us.svelte";

	// `rail`: the dashboard rail lays it out like its rows: the flag centred in the 20px icon
	// column, the code shown or hidden with the other labels (`labelClass`).
	// `item`: a full-width menu row, "Language: English" with the flag in the 20px icon column.
	let {
		class: className,
		rail = false,
		item = false,
		labelClass = "",
		...rest
	}: {
		class?: string;
		rail?: boolean;
		item?: boolean;
		labelClass?: string;
		[key: string]: unknown;
	} = $props();

	const NAMES = { en: "English", pt: "Português" } as const;

	// Shows the current language (flag + code); clicking switches to the other one.
	const current = $derived(locale());
	const other = $derived(current === "pt" ? "en" : "pt");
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

{#snippet flag()}
	{#if current === "pt"}
		<IFlagBr class="h-3 w-4 shrink-0" />
	{:else}
		<IFlagUs class="h-3 w-4 shrink-0" />
	{/if}
{/snippet}

{#if item}
	<button
		{...rest}
		type="button"
		class={className}
		title={t("lang.switch_label")}
		disabled={busy}
		onclick={switchTo}
	>
		<span class="flex w-5 shrink-0 justify-center">{@render flag()}</span>
		<span class="flex-1 text-left">{t("dashboard.lang_item", { name: NAMES[current] })}</span>
	</button>
{:else}
	<Button
		variant="ghost"
		size="sm"
		class={className}
		aria-label={t("lang.switch_label")}
		title={t("lang.switch_label")}
		disabled={busy}
		onclick={switchTo}
	>
		{#if rail}
			<span class="flex w-5 shrink-0 justify-center">{@render flag()}</span>
			<span class={labelClass}>{current.toUpperCase()}</span>
		{:else}
			{@render flag()}
			{current.toUpperCase()}
		{/if}
	</Button>
{/if}
