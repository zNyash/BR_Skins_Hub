<script lang="ts">
	import { normalizeTags } from "$lib/tags";
	import { t } from "$lib/i18n/t.svelte";
	import { Input } from "@brskins/ui/primitives/input";
	import TagChip from "../components/tag-chip.svelte";

	type Props = {
		tags: string[];
		suggestions?: string[];
		id: string;
		label?: string;
		hint?: string;
		placeholder?: string;
		normalize?: (values: string[]) => string[];
	};

	let {
		tags = $bindable(),
		suggestions = [],
		id,
		label: labelProp,
		hint: hintProp,
		placeholder: placeholderProp,
		normalize = normalizeTags
	}: Props = $props();

	// Defaults read here, not in $props(), so they follow a language switch.
	const label = $derived(labelProp ?? t("dashboard.tags.label"));
	const hint = $derived(hintProp ?? t("dashboard.tags.hint"));
	const placeholder = $derived(placeholderProp ?? t("dashboard.tags.placeholder"));

	let input = $state("");

	const unusedSuggestions = $derived(suggestions.filter((tag) => !tags.includes(tag)));

	function addTag() {
		tags = normalize([...tags, input]);
		input = "";
	}

	function handleKeydown(event: KeyboardEvent) {
		if (event.key === "Enter" || event.key === ",") {
			event.preventDefault(); // Enter would otherwise submit the whole form
			addTag();
		}
	}

	function removeTag(tag: string) {
		tags = tags.filter((other) => other !== tag);
	}
</script>

<div class="flex flex-col gap-2">
	<label for={id} class="text-label">
		{label}
		{#if hint}<span class="text-caption text-text-muted">{hint}</span>{/if}
	</label>
	<Input
		{id}
		list="{id}-suggestions"
		{placeholder}
		autocomplete="off"
		class="bg-layer-2"
		bind:value={input}
		onkeydown={handleKeydown}
		onblur={() => input.trim() && addTag()}
	/>
	<datalist id="{id}-suggestions">
		{#each unusedSuggestions as tag (tag)}
			<option value={tag}></option>
		{/each}
	</datalist>
	{#if tags.length > 0}
		<!-- The x buttons are 44px tall inside 28px chips on phones: the row gap keeps them apart. -->
		<div class="flex flex-wrap gap-x-2 gap-y-4 min-[900px]:gap-y-2">
			{#each tags as tag (tag)}
				<TagChip onremove={() => removeTag(tag)} removeLabel={t("dashboard.tags.remove", { tag })}
					>{tag}</TagChip
				>
			{/each}
		</div>
	{/if}
</div>
