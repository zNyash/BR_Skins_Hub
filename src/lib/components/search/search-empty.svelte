<script lang="ts">
	import { Icon } from "@brskins/ui/icon";
	import { Button } from "@brskins/ui/primitives/button";

	/** Shown in place of a list when the search matches nothing. `noun` is plural, e.g. "skins". */
	let { noun, query, onclear }: { noun: string; query: string; onclear: () => void } = $props();
</script>

<div class="flex flex-col items-center justify-center gap-3 p-8 text-center">
	<div class="flex size-10 items-center justify-center rounded-md bg-layer-2 text-text-muted">
		<Icon name="search-x" class="size-5" />
	</div>
	<p class="text-body-strong">No {noun} found</p>
	<p class="text-caption break-words text-text-muted">Nothing matches "{query.trim()}".</p>
	<Button variant="secondary" size="sm" onclick={onclear}>Clear search</Button>
</div>
