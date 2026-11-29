<!-- The `AlertDialogState`: the enclosing dialog store's modality, dismissal and role. -->
<script lang="ts">
	import { DialogRootContext } from "#lib/components/dialog/dialog-context.js";

	let props: Record<string, unknown> = $props();

	const store = DialogRootContext.get("AlertDialog.Popup");
</script>

<div
	{...props}
	data-modal={String(store.modal)}
	data-disable-pointer-dismissal={String(store.disablePointerDismissal)}
	data-role={store.role}
></div>
