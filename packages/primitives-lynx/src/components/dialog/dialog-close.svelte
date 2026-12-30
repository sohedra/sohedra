<!--
  @component
  A view that closes the dialog when pressed. Renders a `<view>` element.
-->
<script lang="ts">
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { useFieldsetButton } from "../../foundation/form/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { DialogRootContext } from "./dialog-context.js";
	import type { DialogCloseProps, DialogCloseState } from "./dialog-types.js";

	// 1. Props
	let { disabled: isDisabled = false, ref = $bindable(null), ...rest }: DialogCloseProps = $props();

	// 2. Store and context
	const dialog = DialogRootContext.get("Dialog.Close");
	const fieldset = useFieldsetButton();
	const disabled = $derived(isDisabled || fieldset.disabled);

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled }));

	// 4. Own wiring
	const state: DialogCloseState = $derived({ disabled });

	function ontap(event: PressEvent) {
		dialog.pressClose({ disabled }, createChangeEventDetails(REASONS.closePress, event));
	}
</script>

<Part bind:ref {state} {ontap} user={rest} after={button.after} />
