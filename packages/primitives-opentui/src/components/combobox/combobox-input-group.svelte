<!--
  @component
  A wrapper for the input and its associated controls. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { elementOf } from "@sohedra/svelte-opentui";

	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxInputGroupProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxInputGroupProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.InputGroup");

	// 4. Own wiring
	/** A press beside the controls in the group focuses the input and opens the popup. */
	function onMouseDown(event: MouseEvent) {
		const { input, trigger, clear } = combobox.elements;
		const target = elementOf(event.target);
		if (event.button !== 0 || [input, trigger, clear].some((control) => control?.contains(target)))
			return;
		event.preventDefault();
		combobox.inputEditing.pressAround(event, () => {
			if (input) input.focus();
		});
	}
	const attachment = attachmentProps((element) => {
		combobox.elements.setInputGroup(element);
		return () => combobox.elements.setInputGroup(null);
	});
</script>

<Part bind:ref state={combobox.inputGroupState} {onMouseDown} {...attachment} user={rest} />
