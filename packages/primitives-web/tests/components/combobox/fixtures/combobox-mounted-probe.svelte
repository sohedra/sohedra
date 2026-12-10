<!-- Reports whether the enclosing combobox's popup is mounted when this part first renders. -->
<script lang="ts">
	import { ComboboxRootContext } from "#lib/components/combobox/combobox-context.js";

	let { onRender }: { onRender: (mounted: boolean) => void } = $props();

	const store = ComboboxRootContext.get("StoreProbe");
	// svelte-ignore state_referenced_locally
	onRender(store.popup.mounted);
</script>
