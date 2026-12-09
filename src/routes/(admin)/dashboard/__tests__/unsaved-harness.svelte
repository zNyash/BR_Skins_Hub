<script lang="ts">
	import { registerEditor } from "../unsaved.svelte";
	import UnsavedBar from "../components/unsaved-bar.svelte";
	import type { SaveStatus } from "../draft.svelte";

	let {
		save,
		reset = () => {},
		dirty = true,
		status = null
	}: {
		save: () => Promise<void>;
		reset?: () => void;
		dirty?: boolean;
		status?: SaveStatus | null;
	} = $props();

	registerEditor({
		isDirty: () => dirty,
		reset: () => reset(),
		save: () => save(),
		status: () => status
	});
</script>

<UnsavedBar />
