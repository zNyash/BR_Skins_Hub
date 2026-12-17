<script lang="ts">
	let { children } = $props();
</script>

<div class="h-dvh overflow-hidden bg-surface">
	{@render children()}
</div>
