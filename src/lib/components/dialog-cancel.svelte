<script lang="ts">
	import { t } from "$lib/i18n/t.svelte";
	import { Button } from "@brskins/ui/primitives/button";
	import * as Dialog from "@brskins/ui/primitives/dialog";
</script>

<Dialog.Close>
	{#snippet child({ props })}
		<Button {...props} type="button" variant="secondary">{t("common.cancel")}</Button>
	{/snippet}
</Dialog.Close>
