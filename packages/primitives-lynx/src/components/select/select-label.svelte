<!--
  @component
  A label for the select. A press on it puts focus on the trigger. Renders a `<view>` element.
-->
<script lang="ts">
	import { fieldValidityMapping } from "../../foundation/form/index.js";
	import { isPhone, lynxPlatform, Part } from "../../foundation/kernel/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectLabelProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectLabelProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Label");

	// 4. Own wiring
	function focusTrigger() {
		// A phone focuses no view.
		if (isPhone()) return;
		if (select.triggerElement && !select.disabled) lynxPlatform.focus.focus(select.triggerElement);
	}
</script>

<Part
	bind:ref
	state={select.field.state}
	attrs={fieldValidityMapping}
	ontap={focusTrigger}
	user={rest}
/>
