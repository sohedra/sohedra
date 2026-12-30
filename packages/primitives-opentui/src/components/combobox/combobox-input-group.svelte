<!--
  @component
  A wrapper for the input and its associated controls. Renders a `<box>` element.
-->
<script lang="ts">
	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import { pressAroundInput } from "./combobox-input-press.js";
	import type { ComboboxInputGroupProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxInputGroupProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.InputGroup");

	// 4. Own wiring
	const attachment = attachmentProps((element) => {
		combobox.elements.setInputGroup(element);
		return () => combobox.elements.setInputGroup(null);
	});
</script>

<Part
	bind:ref
	state={combobox.inputGroupState}
	onMouseDown={(event) => pressAroundInput(combobox, event)}
	{...attachment}
	user={rest}
/>
