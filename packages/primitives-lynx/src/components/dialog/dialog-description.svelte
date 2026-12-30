<!--
  @component
  A paragraph with additional information about the dialog. Renders a `<view>` element.
-->
<script lang="ts">
	import { partId, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import type { DialogDescriptionProps } from "./dialog-types.js";

	// 1. Props
	let { id: idProp, ref = $bindable(null), ...rest }: DialogDescriptionProps = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Description");

	// 4. Own wiring
	// The dialog's description id names this part while it is mounted.
	$effect(() => dialog.descriptionId.claim({}, id));
</script>

<Part bind:ref state={dialog.descriptionState} {id} user={rest} />
