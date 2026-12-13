<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import type { TKey } from "$lib/i18n/dict";
	import { moveVisible } from "@brskins/ui/sortable";
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";
	import { Card } from "@brskins/ui/card";
	import { type ProfileTab } from "../profile-tabs";

	const LABELS: Record<ProfileTab, TKey> = {
		skins: "public.profile.tab.skins",
		about: "public.profile.tab.about",
		setup: "public.profile.tab.setup"
	};

	let {
		order,
		visible,
		onReorder
	}: {
		order: ProfileTab[];
		visible: ProfileTab[];
		onReorder: (order: ProfileTab[]) => void;
	} = $props();

	const move = (from: number, to: number) => onReorder(moveVisible(order, visible, from, to));
</script>

<Card title={t("profile.tab_order.title")} level={2}>
	<p class="text-body text-text-muted">{t("profile.tab_order.hint")}</p>
	<ol class="flex flex-col gap-2">
		{#each visible as tab, i (tab)}
			<li class="flex min-h-11 items-center gap-2 rounded-md bg-layer-2 pr-1 pl-3">
				<span class="w-5 text-caption text-text-muted">{i + 1}</span>
				<span class="flex-1 text-body-strong">{t(LABELS[tab])}</span>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label={t("profile.tab_order.up", { tab: t(LABELS[tab]) })}
					disabled={i === 0}
					onclick={() => move(i, i - 1)}
				>
					<Icon name="arrow-up" />
				</Button>
				<Button
					variant="ghost"
					size="icon-sm"
					aria-label={t("profile.tab_order.down", { tab: t(LABELS[tab]) })}
					disabled={i === visible.length - 1}
					onclick={() => move(i, i + 1)}
				>
					<Icon name="arrow-down" />
				</Button>
			</li>
		{/each}
	</ol>
</Card>
