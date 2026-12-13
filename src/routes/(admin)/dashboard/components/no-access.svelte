<script lang="ts">
	import EmptyState from "./empty-state.svelte";
</script>

<div class="flex h-full items-center justify-center p-6">
	<EmptyState
		icon="lock"
		title="You don't have access"
		text="Your role can't use this part of the dashboard. Ask the Owner if you need it."
	/>
</div>
