<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { timeAgo } from "@brskins/ui/dates";
	import type { WithElementRef } from "@brskins/ui/utils";

	let {
		timestamp,
		ref = $bindable(null),
		...rest
	}: WithElementRef<HTMLAttributes<HTMLElement>> & { timestamp: number } = $props();

	let now = $state(Date.now());

	$effect(() => {
		const timer = setInterval(() => (now = Date.now()), 60_000);
		return () => clearInterval(timer);
	});
</script>

<time bind:this={ref} {...rest} datetime={new Date(timestamp).toISOString()}
	>{timeAgo(timestamp, now)}</time
>
