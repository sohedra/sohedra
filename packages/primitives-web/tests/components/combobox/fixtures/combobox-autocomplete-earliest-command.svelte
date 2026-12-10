<!--
  The `EarliestCommandProbe` tree (combobox/store.test.tsx): the trigger dispatches an
  ArrowDown keydown on itself as soon as its element is attached (the ref callback), before
  the rest of the tree has mounted. Autocomplete.Root is Autocomplete.Root.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { Autocomplete } from "#lib/components/autocomplete/index.js";

	let {
		onOpenChange,
		onDispatch,
	}: { onOpenChange: (open: boolean) => void; onDispatch: () => void } = $props();

	let dispatched = false;
	const dispatchArrowDown: Attachment<HTMLElement> = (element) => {
		if (!dispatched) {
			dispatched = true;
			onDispatch();
			element.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowDown", bubbles: true }));
		}
	};
</script>

<Autocomplete.Root items={["alpha", "beta"]} {onOpenChange}>
	<Autocomplete.Trigger data-testid="trigger" {@attach dispatchArrowDown} />
	<Autocomplete.Portal>
		<Autocomplete.Positioner>
			<Autocomplete.Popup>
				<Autocomplete.Input />
			</Autocomplete.Popup>
		</Autocomplete.Positioner>
	</Autocomplete.Portal>
</Autocomplete.Root>
