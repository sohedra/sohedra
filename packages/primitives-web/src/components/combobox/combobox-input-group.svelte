<!--
  @component
  A wrapper for the input and its associated controls. Renders a `<div>` element.
-->
<script lang="ts">
	import type { MouseEventHandler } from "svelte/elements";

	import { attachRef, contains, Part } from "../../foundation/kernel/index.js";
	import { comboboxControlStateMapping } from "./combobox-attributes.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import { pressAroundInput } from "./combobox-input-press.js";
	import type { ComboboxInputGroupProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxInputGroupProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.InputGroup");

	// 4. Own wiring
	// A press on the group (not on the chips, or something interactive) focuses the input and
	// opens the popup.
	const onmousedown: MouseEventHandler<HTMLElement> = (event) =>
		pressAroundInput(combobox, event, (target) =>
			contains(combobox.elements.chips as Element | null, target),
		);

	// The popup is anchored to the group, and a press on it isn't outside the combobox.
	const attachGroup = attachRef<HTMLElement>(
		(element) => combobox.elements.setInputGroup(element),
		() => combobox.elements.inputGroup as HTMLElement | null,
	);
</script>

<Part
	tag="div"
	bind:ref
	state={combobox.inputGroupState}
	attrs={comboboxControlStateMapping}
	role="group"
	{onmousedown}
	{@attach attachGroup}
	user={rest}
/>
