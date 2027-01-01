import { toast } from "svelte-sonner";
import { t } from "$lib/i18n/t.svelte";

export function useCopyLink() {
	let copied = $state(false);

	async function copy(url: string) {
		try {
			await navigator.clipboard.writeText(url);
		} catch {
			toast.error(t("public.link.copy_failed_detail"));
			return;
		}
		copied = true;
		setTimeout(() => (copied = false), 2000);
	}

	return {
		get copied() {
			return copied;
		},
		copy
	};
}
