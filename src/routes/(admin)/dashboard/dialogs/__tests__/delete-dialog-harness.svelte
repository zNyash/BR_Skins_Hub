<script lang="ts" module>
	export const calls = $state({ count: 0 });
</script>

<script lang="ts">
	import DeleteDialog from "../delete-dialog.svelte";

	let { fail = false }: { fail?: boolean } = $props();
	let open = $state(true);

	async function onConfirm() {
		calls.count++;
		if (fail) throw new Error("Nope");
	}
</script>

<DeleteDialog bind:open name="cosuichi" kind="player" {onConfirm} />
