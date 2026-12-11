<script lang="ts">
	import { untrack } from "svelte";
	import { hasBlankLink } from "$lib/links";
	import type { PlayerWithSkins } from "$lib/types";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import LinksEditor from "$comp/links-editor.svelte";
	import { Card } from "@brskins/ui/card";
	import { sendProfile } from "../save-profile";

	let { player }: { player: PlayerWithSkins } = $props();

	// The editor works on a copy, refreshed only when the saved links themselves change. Other saves
	// on the page (color, bio) reload the player too, and must not wipe links being typed.
	// `saved` is a string, so the effect reruns only when its content differs.
	// svelte-ignore state_referenced_locally
	let draft = $state(copyOf(player.links));

	const saved = $derived(JSON.stringify(player.links ?? []));

	registerEditor({
		isDirty: () => JSON.stringify(draft) !== saved,
		reset: () => (draft = copyOf(player.links)),
		save: async () => {
			if (hasBlankLink(draft)) throw new Error("Fill in or remove the blank link");
			await sendProfile({ links: draft });
		}
	});

	function copyOf(links: PlayerWithSkins["links"]) {
		return (links ?? []).map((link) => ({ ...link }));
	}

	$effect(() => {
		void saved;
		untrack(() => (draft = copyOf(player.links)));
	});
</script>

<Card title="Links" level={2}>
	<LinksEditor bind:links={draft} />
</Card>
