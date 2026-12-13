<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";

	/** Shown in place of a list when the search matches nothing. */
	let {
		noun,
		query,
		onclear
	}: { noun: "players" | "skins" | "devices"; query: string; onclear: () => void } = $props();
</script>

<div class="flex flex-col items-center justify-center gap-3 p-8 text-center">
	<div class="flex size-10 items-center justify-center rounded-md bg-layer-2 text-text-muted">
		<Icon name="search-x" class="size-5" />
	</div>
	<p class="text-body-strong">{t(`public.search.empty.${noun}`)}</p>
	<p class="text-caption break-words text-text-muted">
		{t("public.search.nothing_matches", { query: query.trim() })}
	</p>
	<Button variant="secondary" size="sm" onclick={onclear}>{t("public.search.clear")}</Button>
</div>
