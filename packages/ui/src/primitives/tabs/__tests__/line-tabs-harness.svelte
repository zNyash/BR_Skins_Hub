<script lang="ts">
	import * as Tabs from "../index";

	let value = $state("one");
</script>

<Tabs.Root bind:value>
	<Tabs.List variant="line">
		<Tabs.Trigger value="one">One</Tabs.Trigger>
		<Tabs.Trigger value="two">A much longer second tab</Tabs.Trigger>
	</Tabs.List>
</Tabs.Root>
