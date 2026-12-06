<script lang="ts">
	import { Card } from "./card";
	import { CurveEditor } from "./curve-editor";
	import { FadeText } from "./fade-text";
	import { Icon } from "./icon";
	import { ListRow } from "./list-row";
	import { Popover } from "./popover";
	import { RelativeTime } from "./relative-time";

	let { name, onref }: { name: string; onref: (el: Element | null) => void } = $props();

	let ref = $state<HTMLElement | null>(null);
	let iconRef = $state<Element | null>(null);
	$effect(() => onref(name === "icon" ? iconRef : ref));
</script>

{#if name === "card"}
	<Card bind:ref class="contract-x" data-testid="root">body</Card>
{:else if name === "curve-editor"}
	<CurveEditor
		bind:ref
		value={[0.4, 0.25, 0.8, 0.95]}
		label="Curve"
		class="contract-x"
		data-testid="root"
	/>
{:else if name === "fade-text"}
	<FadeText bind:ref text="Some text" class="contract-x" data-testid="root" />
{:else if name === "icon"}
	<Icon bind:ref={iconRef} name="house" class="contract-x" data-testid="root" />
{:else if name === "list-row"}
	<ListRow bind:ref href="/x" class="contract-x" data-testid="root">
		{#snippet leading()}<span>lead</span>{/snippet}
		body
	</ListRow>
{:else if name === "popover"}
	<Popover bind:ref class="contract-x" data-testid="root">
		{#snippet trigger(props)}<button {...props}>Open</button>{/snippet}
		inside
	</Popover>
{:else if name === "relative-time"}
	<RelativeTime bind:ref timestamp={0} class="contract-x" data-testid="root" />
{/if}
