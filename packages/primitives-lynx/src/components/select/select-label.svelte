<!--
  @component
  A label for the select. A press on it puts focus on the trigger, or opens the popup on a phone, which
  focuses no trigger. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

	import { isOnPressable } from "../../foundation/button/index.js";
	import { fieldValidityMapping } from "../../foundation/form/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { pressListLabel } from "../../foundation/list/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectLabelProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectLabelProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Label");

	// 4. Own wiring
	function pressTrigger(event: LynxTouchEvent) {
		// A press on a button in the label is that button's own.
		if (isOnPressable(event.currentTarget, event.target)) return;
		// One that is off takes no focus, but in a toolbar.
		pressListLabel(select.triggerElement, event);
	}
</script>

<Part
	bind:ref
	state={select.field.state}
	attrs={fieldValidityMapping}
	ontap={pressTrigger}
	user={rest}
/>
