<script lang="ts">
	import { resolve } from "$app/paths";
	import { Icon } from "@brskins/ui/icon";
	import { t } from "$lib/i18n/t.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import { Separator } from "@brskins/ui/primitives/separator";

	let { children } = $props();
</script>

<div class="flex h-dvh flex-col overflow-hidden bg-surface">
	<header
		class="flex h-11 w-full items-center justify-start gap-3 border-b border-layer-2 bg-surface px-1"
	>
		<Button variant="ghost" class="-mr-3" href={resolve("/")}>
			<Icon name="arrow-left" class="size-4" />
			{t("dashboard.back_to_website")}
		</Button>
		<Separator orientation="vertical" class="h-4!" />
		<span class="text-body-strong text-text">{t("dashboard.title")}</span>
	</header>
	<div class="flex-1 overflow-hidden">
		{@render children()}
	</div>
</div>
