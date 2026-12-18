<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import type { PlayerWithSkins } from "$lib/types";
	import LinksCard from "./links-card.svelte";
	import PreferencesCard from "./preferences-card.svelte";
	import TabOrderCard from "./tab-order-card.svelte";
	import ThemeCard from "./theme-card.svelte";
	import YourPageCard from "./your-page-card.svelte";
	import type { ProfileTab } from "../profile-tabs";

	let {
		player,
		order,
		visible,
		onReorder,
		onEditTheme
	}: {
		player: PlayerWithSkins;
		order: ProfileTab[];
		visible: ProfileTab[];
		onReorder: (order: ProfileTab[]) => void;
		onEditTheme: () => void;
	} = $props();
</script>

<div role="tabpanel" class="flex flex-col gap-3">
	<p class="text-body text-text-muted">{t("profile.settings.only_you")}</p>
	<div class="grid grid-cols-1 items-stretch gap-4 min-[760px]:grid-cols-2">
		<ThemeCard {onEditTheme} />
		<LinksCard {player} />
		<TabOrderCard {order} {visible} {onReorder} />
		<PreferencesCard />
		<YourPageCard {player} />
	</div>
</div>
