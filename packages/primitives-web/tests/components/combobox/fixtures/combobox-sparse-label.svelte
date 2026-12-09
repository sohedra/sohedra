<!--
  Registers, at index 0 of the enclosing combobox's collection, an entry labelled "apple" with no
  value (the `SparseRegistry`, which writes `labelsRef.current[0]` and deletes
  `valuesRef.current[0]`).
-->
<script lang="ts">
	import { ComboboxRootContext } from "#lib/components/combobox/combobox-context.js";

	const store = ComboboxRootContext.get("StoreProbe");

	// registration: a detached element holds the label-only entry while this probe is mounted.
	$effect(() => {
		const element = document.createElement("span");
		return store.collection.register(
			element,
			{
				metadata: null,
				facts: () => ({ hidden: false, disabled: false, nativelyDisabled: false, label: "apple" }),
			},
			store.collection.createOwner(),
		);
	});
</script>
