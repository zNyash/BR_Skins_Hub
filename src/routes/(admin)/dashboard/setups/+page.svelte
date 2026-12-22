<script lang="ts">
	import { goto, invalidate } from "$app/navigation";
	import { resolve } from "$app/paths";
	import { toast } from "svelte-sonner";
	import { request } from "$lib/api";
	import { cn } from "@brskins/ui/utils";
	import { t } from "$lib/i18n/t.svelte";
	import { DEVICE_ICONS } from "$lib/setup/devices";
	import Avatar from "$comp/avatar.svelte";
	import { Card } from "@brskins/ui/card";
	import { Icon } from "@brskins/ui/icon";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
	import * as Tabs from "@brskins/ui/primitives/tabs";
	import { Button } from "@brskins/ui/primitives/button";
	import EmptyState from "../components/empty-state.svelte";
	import DeviceCreatorDialog from "../dialogs/device-creator-dialog.svelte";
	import LinkDeviceDialog from "../dialogs/link-device-dialog.svelte";
	import { groupPlayers, linkGroups, type LinkGroup } from "../setup-link-groups";

	const ROW =
		"flex flex-col gap-3 rounded-md bg-layer-2 p-3 min-[900px]:flex-row min-[900px]:items-center";

	let { data } = $props();

	let tab = $state("waiting");
	let linking = $state<LinkGroup | null>(null);
	let creatingFor = $state<LinkGroup | null>(null);
	let deviceDialogOpen = $state(false);

	const allGroups = $derived(linkGroups(data.players, data.devices, data.ignored_models));
	const groups = $derived(allGroups.filter((g) => !g.ignored));
	const ignoredGroups = $derived(allGroups.filter((g) => g.ignored));

	function groupCaption(g: LinkGroup) {
		const setups = t("dashboard.setups", { count: g.cards.length });
		if (g.ignored === "forever") return t("dashboard.home.caption.ignored_forever", { setups });
		if (g.ignored) return t("dashboard.home.caption.ignored", { setups });
		if (g.allKept) return t("dashboard.home.caption.kept", { setups });
		if (!g.closest) return t("dashboard.home.caption.not_in_catalog", { setups });
		const variants = g.variants.map((v) => `“${v}”`).join(", ");
		return t("dashboard.home.caption.typed_as", { setups, variants });
	}

	// "Ignore" flags the group's cards (a player's next save of the card clears it); "Ignore forever"
	// stores the typed model, which hides every card typed that way.
	async function ignore(g: LinkGroup, forever: boolean) {
		try {
			if (forever) {
				await request("/api/setup-links/ignore-model", {
					method: "POST",
					body: { type: g.type, model: g.variants[0] }
				});
				await invalidate("app:ignored-models");
			} else {
				await request("/api/setup-links/ignore", { method: "POST", body: { cards: g.cards } });
				await invalidate("app:players");
			}
			toast.success(
				t(forever ? "dashboard.home.ignored_forever_toast" : "dashboard.home.ignored_toast", {
					name: g.label
				})
			);
		} catch (e) {
			toast.error((e as Error).message);
		}
	}

	async function unignore(g: LinkGroup) {
		try {
			if (g.ignored === "forever") {
				await request("/api/setup-links/ignore-model", {
					method: "DELETE",
					body: { type: g.type, key: g.key }
				});
				await invalidate("app:ignored-models");
			} else {
				await request("/api/setup-links/ignore", { method: "DELETE", body: { cards: g.cards } });
				await invalidate("app:players");
			}
			toast.success(t("dashboard.home.unignored_toast", { name: g.label }));
		} catch (e) {
			toast.error((e as Error).message);
		}
	}

	function createFor(g: LinkGroup) {
		creatingFor = g;
		deviceDialogOpen = true;
	}
</script>

{#snippet groupInfo(group: LinkGroup)}
	{@const who = groupPlayers(group.cards, data.players)}
	<div class={cn("flex min-w-0 flex-1 items-center gap-3", group.ignored && "opacity-60")}>
		<div
			class="flex size-10 shrink-0 items-center justify-center rounded-md bg-layer-3 text-text-muted"
		>
			<Icon name={DEVICE_ICONS[group.type]} />
		</div>
		<div class="flex min-w-0 flex-col gap-1">
			<span class="truncate text-body-strong">{group.label}</span>
			<span class="text-caption text-text-muted">{groupCaption(group)}</span>
			{#if group.closest}
				<span class="flex min-w-0 items-center gap-2 text-caption text-text-muted">
					{t("dashboard.home.closest")}
					<span
						class="flex h-5 w-8 shrink-0 items-center justify-center overflow-hidden rounded-sm bg-layer-4"
					>
						{#if group.closest.image_url}
							<img src={group.closest.image_url} alt="" class="size-full object-contain" />
						{:else}
							<Icon name={DEVICE_ICONS[group.type]} class="size-3" />
						{/if}
					</span>
					<span class="truncate text-text">{group.closest.name}</span>
				</span>
			{/if}
			<span class="flex flex-wrap items-center gap-2">
				{#each who.shown as player (player._id)}
					<a
						href="{resolve(`/player/${player.osu_id}`)}?tab=setup"
						class="flex min-w-0 items-center gap-1 rounded-sm text-caption text-text-muted transition-colors duration-fast hover:text-text"
					>
						<Avatar osuId={player.osu_id} name={player.name} size="xs" />
						<span class="max-w-32 truncate">{player.name}</span>
					</a>
				{/each}
				{#if who.more > 0}
					<span class="text-caption text-text-muted">
						{t("dashboard.home.more_players", { count: who.more })}
					</span>
				{/if}
			</span>
		</div>
	</div>
{/snippet}

<div class="h-full overflow-y-auto p-4 md:p-6">
	<div class="mx-auto flex max-w-3xl flex-col gap-6">
		<h1 class="text-page-title">{t("dashboard.section.setups")}</h1>

		<Tabs.Root bind:value={tab} class="flex flex-col gap-4">
			<Tabs.List aria-label={t("dashboard.section.setups")}>
				<Tabs.Trigger value="waiting">
					{t("dashboard.setups.tab_waiting", { count: groups.length })}
				</Tabs.Trigger>
				<Tabs.Trigger value="ignored">
					{t("dashboard.setups.tab_ignored", { count: ignoredGroups.length })}
				</Tabs.Trigger>
			</Tabs.List>

			<Tabs.Content value="waiting">
				<Card level={2}>
					{#if groups.length === 0}
						<EmptyState icon="circle-check" title={t("dashboard.home.nothing_to_link")} />
					{:else}
						<ul class="flex flex-col gap-2">
							{#each groups as group (group.type + group.key)}
								<li class={ROW}>
									{@render groupInfo(group)}
									<div class="flex shrink-0 gap-2">
										<!-- A close match can still be a different device (Akko FUN60 HE vs TAC75 HE), so
										     Create is always offered. -->
										<Button
											type="button"
											variant="secondary"
											class="h-11 bg-layer-3 hover:bg-layer-4 min-[900px]:h-8"
											onclick={() => createFor(group)}
										>
											<Icon name="plus" />
											{t("dashboard.home.create_device")}
										</Button>
										<Button
											type="button"
											variant="secondary"
											class="h-11 bg-layer-3 hover:bg-layer-4 min-[900px]:h-8"
											onclick={() => (linking = group)}
										>
											{t("dashboard.home.choose")}
										</Button>
										<DropdownMenu.Root>
											<DropdownMenu.Trigger>
												{#snippet child({ props })}
													<Button
														{...props}
														type="button"
														variant="secondary"
														aria-label={t("dashboard.home.more_for", { name: group.label })}
														class="size-11 bg-layer-3 p-0 hover:bg-layer-4 min-[900px]:size-8"
													>
														<Icon name="ellipsis" />
													</Button>
												{/snippet}
											</DropdownMenu.Trigger>
											<DropdownMenu.Content align="end">
												<DropdownMenu.Item onSelect={() => ignore(group, false)}>
													<Icon name="eye-off" class="size-4" />
													{t("dashboard.home.ignore")}
												</DropdownMenu.Item>
												<DropdownMenu.Item onSelect={() => ignore(group, true)}>
													<Icon name="ban" class="size-4" />
													{t("dashboard.home.ignore_forever")}
												</DropdownMenu.Item>
											</DropdownMenu.Content>
										</DropdownMenu.Root>
									</div>
								</li>
							{/each}
						</ul>
					{/if}
				</Card>
			</Tabs.Content>

			<Tabs.Content value="ignored">
				<Card level={2}>
					{#if ignoredGroups.length === 0}
						<EmptyState icon="eye-off" title={t("dashboard.setups.none_ignored")} />
					{:else}
						<ul class="flex flex-col gap-2">
							{#each ignoredGroups as group (group.type + group.key + group.ignored)}
								<li class={ROW}>
									{@render groupInfo(group)}
									<div class="flex shrink-0 gap-2">
										<Button
											type="button"
											variant="secondary"
											class="h-11 bg-layer-3 hover:bg-layer-4 min-[900px]:h-8"
											onclick={() => unignore(group)}
										>
											<Icon name="undo-2" />
											{t("dashboard.home.unignore")}
										</Button>
									</div>
								</li>
							{/each}
						</ul>
					{/if}
				</Card>
			</Tabs.Content>
		</Tabs.Root>
	</div>
</div>

<LinkDeviceDialog group={linking} devices={data.devices} onClose={() => (linking = null)} />
<DeviceCreatorDialog
	bind:open={deviceDialogOpen}
	initial={creatingFor ? { name: creatingFor.variants[0], type: creatingFor.type } : undefined}
	onCreated={(id) => goto(resolve(`/dashboard/devices/${id}`))}
/>
