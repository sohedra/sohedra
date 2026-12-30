<!--
  @component
  A view that closes the popover when tapped. Renders a `<view>` element.
-->
<script lang="ts">
	import { createChangeEventDetails, REASONS } from "@sohedra/primitives-core/foundation/kernel";
	import { useClosePart } from "@sohedra/primitives-core/foundation/popup";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { useFieldsetButton } from "../../foundation/form/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { PopoverPopupContext, PopoverRootContext } from "./popover-context.js";
	import type { PopoverCloseProps } from "./popover-types.js";

	// 1. Props
	let {
		disabled: isDisabled = false,
		ref = $bindable(null),
		...rest
	}: PopoverCloseProps = $props();

	// 2. Store and context
	const popover = PopoverRootContext.get("Popover.Close");
	const popup = PopoverPopupContext.getOr(null);
	const fieldset = useFieldsetButton();
	const disabled = $derived(isDisabled || fieldset.disabled);

	// 3. Shared behaviours
	// Counted by the Popup it is in (a modal popover traps focus only with a Close part inside).
	useClosePart(popup);

	const button = useButton(() => ({ disabled }));

	// 4. Own wiring
	function ontap(event: PressEvent) {
		popover.pressClose({ disabled }, createChangeEventDetails(REASONS.closePress, event));
	}
</script>

<Part bind:ref state={popover.closeState} {ontap} user={rest} after={button.after} />
