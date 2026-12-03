<!-- The `DialogOpenChangeSpy`: listens to the dialog's internal open-change events. -->
<script lang="ts">
	import { DialogRootContext } from "#lib/components/dialog/dialog-context.js";

	let {
		onOpenChange,
	}: {
		onOpenChange: (details: { open: boolean; reason: string | null | undefined }) => void;
	} = $props();

	const store = DialogRootContext.get("Dialog.Popup");

	$effect(() => {
		const handler = (details: { open: boolean; reason: string | null | undefined }) =>
			onOpenChange(details);
		store.popup.events.on("openchange", handler);
		return () => store.popup.events.off("openchange", handler);
	});
</script>
