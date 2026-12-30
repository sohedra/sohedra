<!--
  @component
  A view that removes a chip when pressed. Renders a `<view>` element.
-->
<script lang="ts">
	import { type PressEvent, useButton } from "../../foundation/button/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import { takeRemovePress } from "./combobox-chip-press.js";
	import { ComboboxChipContext, ComboboxRootContext } from "./combobox-context.js";
	import { focusComboboxControl } from "./combobox-focus.js";
	import type { ComboboxChipRemoveProps } from "./combobox-types.js";

	// 1. Props
	let { disabled = false, ref = $bindable(null), ...rest }: ComboboxChipRemoveProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.ChipRemove");
	const chip = ComboboxChipContext.get("Combobox.ChipRemove");

	// 3. Shared behaviours
	const button = useButton(() => ({
		disabled: !chip.removeInteractive(disabled),
		focusableWhenDisabled: true,
		tabStop: false,
	}));

	// 4. Own wiring
	/** Removes the chip. The input keeps focus, or takes it on a desktop. */
	function ontap(event: PressEvent) {
		const details = chip.remove(event, event.type === "keydown" ? "keyboard" : undefined);
		if (!details.isPropagationAllowed) {
			takeRemovePress(event);
		}
		focusComboboxControl(combobox);
	}
</script>

<Part
	bind:ref
	state={{ disabled: chip.removeDisabled(disabled) }}
	{ontap}
	user={rest}
	after={button.after}
/>
