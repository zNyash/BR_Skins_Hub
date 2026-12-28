<script lang="ts">
	import type { ComponentProps } from "svelte";
	import DeviceDialog from "../device-dialog.svelte";

	let props: Omit<ComponentProps<typeof DeviceDialog>, "open"> = $props();

	let open = $state(false);
</script>

<button type="button" onclick={() => (open = true)}>Open device</button>
<DeviceDialog bind:open {...props} />
