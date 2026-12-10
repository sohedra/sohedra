<!--
  @component
  A button to remove a chip. Renders a `<button>` element.
-->
<script lang="ts">
	import type { KeyboardEventHandler, MouseEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import { isHTMLElement, Part, stopEvent } from "../../foundation/kernel/index.js";
	import { ComboboxChipContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxChipRemoveProps } from "./combobox-types.js";

	// 1. Props
	let {
		nativeButton = true,
		disabled = false,
		ref = $bindable(null),
		...rest
	}: ComboboxChipRemoveProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.ChipRemove");
	const chip = ComboboxChipContext.get("Combobox.ChipRemove");

	const removeDisabled = $derived(chip.removeDisabled(disabled));

	// 3. Shared behaviours
	const button = useButton(() => ({
		disabled: !chip.removeInteractive(disabled),
		native: nativeButton,
		focusableWhenDisabled: true,
	}));

	// 4. Own wiring
	const focusInput = () => {
		const input = combobox.elements.input;
		if (isHTMLElement(input)) {
			input.focus();
		}
	};
	// The input keeps focus.
	const onmousedown: MouseEventHandler<HTMLElement> = (event) => event.preventDefault();
	// A press removes the chip; a click reports no input that moved the highlight.
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		const details = chip.remove(event);
		focusInput();
		if (!details.isPropagationAllowed) {
			event.stopPropagation();
		}
	};
	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		if (event.key === "Enter" || event.key === " ") {
			const details = chip.remove(event, "keyboard");
			focusInput();
			if (!details.isPropagationAllowed) {
				stopEvent(event);
			}
		}
	};
</script>

<Part
	tag="button"
	bind:ref
	state={{ disabled: removeDisabled }}
	tabindex={-1}
	{onmousedown}
	{onclick}
	{onkeydown}
	user={rest}
	after={button.after}
/>
