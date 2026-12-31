<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { MOTION_CHOICES, motionChoice, type MotionChoice } from "$lib/motion-choice.svelte";
	import { Icon } from "@brskins/ui/icon";
	import * as DropdownMenu from "@brskins/ui/primitives/dropdown-menu";
</script>

<!-- In the footer, so visitors with no Settings window can pick it too. -->
<DropdownMenu.Root>
	<DropdownMenu.Trigger
		class="flex h-9 items-center gap-1 rounded-md px-2 text-label text-text-muted hover:bg-layer-2 hover:text-text focus-visible:outline-2 focus-visible:outline-accent-color pointer-coarse:h-11"
	>
		{t("public.motion.menu", { choice: t(`public.motion.${motionChoice.value}`) })}
		<Icon name="chevron-down" class="size-3.5" />
	</DropdownMenu.Trigger>
	<DropdownMenu.Content align="center" class="w-auto">
		<DropdownMenu.RadioGroup
			bind:value={
				() => motionChoice.value, (next: string) => (motionChoice.value = next as MotionChoice)
			}
		>
			{#each MOTION_CHOICES as choice (choice)}
				<DropdownMenu.RadioItem value={choice}
					>{t(`public.motion.${choice}`)}</DropdownMenu.RadioItem
				>
			{/each}
		</DropdownMenu.RadioGroup>
	</DropdownMenu.Content>
</DropdownMenu.Root>
