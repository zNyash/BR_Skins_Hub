<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { hasBlankLink } from "$lib/links";
	import type { PlayerWithSkins } from "$lib/types";
	import { registerEditor } from "$lib/unsaved/context.svelte";
	import { createDraft } from "$lib/unsaved/draft.svelte";
	import LinksEditor from "$comp/links-editor.svelte";
	import { Card } from "@brskins/ui/card";
	import { sendProfile } from "../save-profile";

	let { player }: { player: PlayerWithSkins } = $props();

	type Links = NonNullable<PlayerWithSkins["links"]>;

	// Compared by content: other saves on the page (color, bio) reload the player with equal links.
	const links = createDraft<Links>({
		loaded: () => player.links ?? [],
		isChanged: (draft, base) => JSON.stringify(draft) !== JSON.stringify(base),
		problem: (draft) => (hasBlankLink(draft) ? t("profile.links.blank") : null),
		// links_base is what this page loaded: the save fails if someone (an admin) changed the links
		// since, instead of quietly overwriting their edit.
		send: (draft) => sendProfile({ links: draft, links_base: player.links ?? [] })
	});

	registerEditor(links);
</script>

<Card title={t("public.profile.links")} level={2}>
	<LinksEditor bind:links={links.draft} />
</Card>
