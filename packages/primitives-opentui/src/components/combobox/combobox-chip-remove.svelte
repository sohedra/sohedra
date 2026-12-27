<!--
  @component
  A box that removes a chip when pressed. Renders a `<box>` element.
-->
<script lang="ts">
	import { type PressEvent, useButton } from "../../foundation/button/index.js";
	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { ComboboxChipContext, ComboboxRootContext } from "./combobox-context.js";
	import { chipButtons } from "./combobox-marks.js";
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
	}));

	// 4. Own wiring
	const attachment = attachmentProps(chipButtons.attach);
	/** Removes the chip. The input has focus then. */
	function onPress(event: PressEvent) {
		chip.remove(event, "name" in event ? "keyboard" : undefined);
		combobox.elements.input?.focus();
	}
</script>

<Part
	bind:ref
	state={{ disabled: chip.removeDisabled(disabled) }}
	{onPress}
	{...attachment}
	user={rest}
	after={[button.after, { focusable: false }]}
/>
