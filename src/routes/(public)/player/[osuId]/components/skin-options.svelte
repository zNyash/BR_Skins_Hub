<script lang="ts">
	import { toast } from "svelte-sonner";
	import { t } from "$lib/i18n/t.svelte";
	import { invalidate } from "$app/navigation";
	import { MODS, orderMods, type Mod } from "$convex/lib/playerSkins";
	import type { PlayerSkin } from "$lib/types";
	import { Icon } from "@brskins/ui/icon";
	import * as Popover from "@brskins/ui/primitives/popover";
	import { Switch } from "@brskins/ui/primitives/switch";
	import { saveSkin } from "../save-skin";

	let {
		skin,
		player
	}: {
		skin: PlayerSkin;
		player: { _id: string; osu_id: number };
	} = $props();

	type Flags = { main: boolean; hidden: boolean; mods: Mod[] };

	const saved = (): Flags => ({ main: skin.main, hidden: skin.hidden, mods: skin.mods });

	let open = $state(false);
	// What the popover shows: changed right away on each click. While saves are running it is the
	// source of truth; once they finish, the reloaded `skin` takes over again.
	let flags = $state<Flags>(saved());
	let busy = $state(false);
	// The latest state still to send. Saves go one at a time, so an older one never lands last.
	let wanted: Flags | null = null;

	$effect(() => {
		const next = saved();
		if (!busy) flags = next;
	});

	function change(next: Flags) {
		const wasHidden = flags.hidden;
		flags = next;
		wanted = next;
		// Hiding unmounts this card unless hidden skins are shown, so close the popover first.
		if (next.hidden && !wasHidden) open = false;
		if (!busy) flush();
	}

	async function flush() {
		busy = true;
		try {
			while (wanted) {
				const body = wanted;
				wanted = null;
				await saveSkin(player._id, player.osu_id, skin._id, body);
			}
		} catch (err) {
			// Back to what the server has; anything queued after the failure is dropped with it.
			wanted = null;
			flags = saved();
			toast.error(err instanceof Error ? err.message : t("profile.skin.save_failed"));
		}
		try {
			await invalidate(`app:player:${player.osu_id}`);
		} finally {
			busy = false;
		}
		// A toggle made while the player reloaded is still waiting: send it too.
		if (wanted) flush();
	}

	function toggleMod(mod: Mod) {
		const mods = flags.mods.includes(mod)
			? flags.mods.filter((m) => m !== mod)
			: orderMods([...flags.mods, mod]);
		change({ ...flags, mods });
	}
</script>

<Popover.Root bind:open>
	<Popover.Trigger
		aria-label={t("profile.skin.options", { name: skin.name })}
		title={t("profile.skin.options_title")}
		class="flex size-8 press items-center justify-center rounded-md bg-layer-2 text-text shadow-float hover:bg-layer-3"
	>
		<Icon name="ellipsis" />
	</Popover.Trigger>
	<Popover.Content align="end">
		<label class="flex items-center justify-between gap-2">
			<span class="flex items-center gap-2"
				><Icon name="star" class="size-4" />{t("profile.skin.main")}</span
			>
			<Switch checked={flags.main} onCheckedChange={(main) => change({ ...flags, main })} />
		</label>
		<label class="flex items-center justify-between gap-2">
			<span class="flex items-center gap-2"
				><Icon name="eye-off" class="size-4" />{t("profile.skin.hide")}</span
			>
			<Switch checked={flags.hidden} onCheckedChange={(hidden) => change({ ...flags, hidden })} />
		</label>
		<div class="flex flex-col gap-2">
			<span class="text-label text-text-muted">{t("profile.skin.mods")}</span>
			<div class="flex flex-wrap gap-1">
				{#each MODS as mod (mod)}
					{@const on = flags.mods.includes(mod)}
					<button
						type="button"
						aria-pressed={on}
						onclick={() => toggleMod(mod)}
						class="h-8 min-w-10 press rounded-md px-2 font-mono text-caption font-semibold {on
							? 'bg-accent-color text-on-accent'
							: 'bg-layer-3 text-text-muted hover:text-text'}">{mod}</button
					>
				{/each}
			</div>
		</div>
	</Popover.Content>
</Popover.Root>
