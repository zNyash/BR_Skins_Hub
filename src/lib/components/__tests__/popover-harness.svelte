<script lang="ts">
	import Popover from "../popover.svelte";
</script>

<Popover class="p-3">
	{#snippet trigger(props)}
		<button {...props}>Open</button>
	{/snippet}
	<p>Inside</p>
	<button>Inner</button>
</Popover>
<button style="margin-top: 400px">Outside</button>
