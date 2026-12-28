<!--
  @component
  A label for the select. A press on it puts focus on the trigger. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxElement, LynxTouchEvent } from "@sohedra/svelte-lynx";

	import { InLabelContext } from "../../foundation/button/index.js";
	import { fieldValidityMapping } from "../../foundation/form/index.js";
	import { isPhone, lynxPlatform, Part } from "../../foundation/kernel/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectLabelProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectLabelProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Label");
	const pressables = new Set<LynxElement>();
	InLabelContext.set(pressables);

	// 4. Own wiring
	function focusTrigger(event: LynxTouchEvent) {
		// A phone focuses no view.
		if (isPhone()) return;
		// A press on a button in the label is that button's own.
		for (const pressable of pressables) {
			if (pressable.contains(event.target)) return;
		}
		// One that is off takes no focus, but in a toolbar.
		if (select.triggerElement) lynxPlatform.focus.focus(select.triggerElement);
	}
</script>

<Part
	bind:ref
	state={select.field.state}
	attrs={fieldValidityMapping}
	ontap={focusTrigger}
	user={rest}
/>
