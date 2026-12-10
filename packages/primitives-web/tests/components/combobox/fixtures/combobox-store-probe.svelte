<!--
  Hands the enclosing combobox's store to `onStore` (the `StoreProbe`), and with `observed`
  `onObserve` gets `inline:inputOwnsFormValue` on every run of an effect that reads both (the
  original's `OwnershipProbe`, which re-renders from its own store subscription).
-->
<script lang="ts">
	import type { ComboboxStore } from "@sohedra/primitives-core/combobox";

	import { ComboboxRootContext } from "#lib/components/combobox/combobox-context.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	let {
		onStore,
		onObserve,
	}: {
		onStore?: (store: ComboboxStore<WebTypes>) => void;
		onObserve?: (entry: string) => void;
	} = $props();

	const store = ComboboxRootContext.get("StoreProbe");
	// svelte-ignore state_referenced_locally
	onStore?.(store);

	$effect(() => {
		const entry = `${store.inline}:${store.inputOwnsFormValue}`;
		onObserve?.(entry);
	});
</script>
