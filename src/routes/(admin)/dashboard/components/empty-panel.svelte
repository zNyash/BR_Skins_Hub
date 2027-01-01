<script lang="ts">
	import type { ComponentProps } from "svelte";
	import EmptyState from "./empty-state.svelte";

	// An empty state filling the editor side of a list page.
	let props: ComponentProps<typeof EmptyState> = $props();
</script>

<div class="flex h-full items-center justify-center rounded-xl bg-layer-1">
	<EmptyState {...props} />
</div>
