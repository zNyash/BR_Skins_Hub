<script lang="ts">
	import { toast } from "svelte-sonner";
	import { invalidate } from "$app/navigation";
	import { request } from "$lib/api";
	import { locale, t } from "$lib/i18n/t.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { cn } from "@brskins/ui/utils";
	import IFlagBr from "$comp/icons/i-flag-br.svelte";
	import IFlagUs from "$comp/icons/i-flag-us.svelte";

	// `item`: a full-width menu row, "Language: English" with the flag in the 20px icon column.
	let {
		class: className,
		item = false,
		...rest
	}: {
		class?: string;
		item?: boolean;
		[key: string]: unknown;
	} = $props();

	const NAMES = { en: "English", pt: "Português" } as const;

	// The navbar button shows the language a click switches to (flag + code); the menu row names
	// the current one.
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

{#snippet flag(lang: "en" | "pt")}
	{#if lang === "pt"}
		<IFlagBr class="h-3 w-4 shrink-0" />
	{:else}
		<IFlagUs class="h-3 w-4 shrink-0" />
	{/if}
{/snippet}

{#if item}
	<button
		{...rest}
		type="button"
		class={cn("w-full", className)}
		title={t("lang.switch_to", { name: NAMES[other] })}
		disabled={busy}
		onclick={switchTo}
	>
		<span class="flex w-5 shrink-0 justify-center">{@render flag(current)}</span>
		<span class="flex-1 text-left">{t("lang.item", { name: NAMES[current] })}</span>
	</button>
{:else}
	<Button
		variant="ghost"
		size="sm"
		class={className}
		aria-label={t("lang.switch_to", { name: NAMES[other] })}
		title={t("lang.switch_to", { name: NAMES[other] })}
		disabled={busy}
		onclick={switchTo}
	>
		{@render flag(other)}
		{other.toUpperCase()}
	</Button>
{/if}
