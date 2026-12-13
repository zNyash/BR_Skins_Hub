<script lang="ts">
	import type { HTMLAttributes } from "svelte/elements";
	import { timeAgo } from "@brskins/ui/dates";
	import type { WithElementRef } from "@brskins/ui/utils";

	let {
		timestamp,
		locale = "en-US",
		justNowLabel = "just now",
		ref = $bindable(null),
		...rest
	}: WithElementRef<HTMLAttributes<HTMLElement>> & {
		timestamp: number;
		/** Intl locale, e.g. "pt-BR". */
		locale?: string;
		justNowLabel?: string;
	} = $props();

	let now = $state(Date.now());

	$effect(() => {
		const timer = setInterval(() => (now = Date.now()), 60_000);
		return () => clearInterval(timer);
	});
</script>

<time bind:this={ref} {...rest} datetime={new Date(timestamp).toISOString()}
	>{timeAgo(timestamp, now, locale, justNowLabel)}</time
>
