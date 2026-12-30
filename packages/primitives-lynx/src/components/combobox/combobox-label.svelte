<!--
  @component
  A label for the combobox. A press on it puts focus on the trigger, or on an input that is no part of the popup. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxTouchEvent } from "@sohedra/svelte-lynx";

	import { isOnPressable } from "../../foundation/button/index.js";
	import { fieldValidityMapping } from "../../foundation/form/index.js";
	import { isPhone, lynxPlatform, Part } from "../../foundation/kernel/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxLabelProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxLabelProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Label");

	// 4. Own wiring
	function focusControl(event: LynxTouchEvent) {
		// A phone focuses no trigger.
		if (isPhone() && combobox.inputInsidePopup) return;
		// A press on a button in the label is that button's own.
		if (isOnPressable(event.currentTarget, event.target)) return;
		if (combobox.focusElement && !combobox.disabled)
			lynxPlatform.focus.focus(combobox.focusElement);
	}
</script>

<Part
	bind:ref
	state={combobox.field.state}
	attrs={fieldValidityMapping}
	ontap={focusControl}
	user={rest}
/>
