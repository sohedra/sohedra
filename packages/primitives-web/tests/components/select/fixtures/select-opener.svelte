<!--
  A child of Select.Root that reads the root's store from its context and, when its element first
  attaches, opens the select through the store's `setOpen`.
-->
<script lang="ts">
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import type { Attachment } from "svelte/attachments";

	import { SelectRootContext } from "#lib/components/select/select-context.js";

	let { onInvoke }: { onInvoke: () => void } = $props();

	const store = SelectRootContext.get("SelectOpener");

	let invoked = false;
	const open: Attachment<HTMLElement> = () => {
		if (!invoked) {
			invoked = true;
			onInvoke();
			// Boundary: an opaque event, as a part would pass its own.
			store.popup.setOpen(true, createChangeEventDetails(REASONS.none, new Event("none") as never));
		}
	};
</script>

<div {@attach open}></div>
