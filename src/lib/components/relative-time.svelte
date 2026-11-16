<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { timeAgo } from "$lib/dates";

	/**
	 * "4 months ago" for a timestamp, refreshed every minute. No tooltip of its own: wrap it in a
	 * Popover (or pass `title`) to show the full date.
	 */
	let { timestamp, ...rest }: { timestamp: number } & HTMLAttributes<HTMLElement> = $props();

	let now = $state(Date.now());

	$effect(() => {
		const timer = setInterval(() => (now = Date.now()), 60_000);
		return () => clearInterval(timer);
	});
</script>

<time {...rest} datetime={new Date(timestamp).toISOString()}>{timeAgo(timestamp, now)}</time>
