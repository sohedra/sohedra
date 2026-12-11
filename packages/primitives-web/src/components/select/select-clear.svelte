<!--
  @component
  A button that clears the input text, not the selected value. It's hidden from assistive
  technology and isn't focusable. Requires the select to be wrapped in `Select.FilterProvider`.
  Renders a `<button>` element when the input has text.
-->
<script lang="ts">
	import type { MouseEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import { isHTMLElement, Part } from "../../foundation/kernel/index.js";
	import { useSelectFilterPart } from "./select-filter.svelte.js";
	import type { SelectClearProps, SelectClearState } from "./select-types.js";

	// 1. Props
	let {
		disabled: disabledProp = false,
		nativeButton = true,
		ref = $bindable(null),
		...rest
	}: SelectClearProps = $props();

	// 2. Store and context
	const { filter } = useSelectFilterPart("Clear");
	const disabled = $derived(filter.clearDisabled(disabledProp));
	const state: SelectClearState = $derived({ disabled });

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled, native: nativeButton }));

	// 4. Own wiring
	// A pointer press doesn't take focus from the input.
	const onmousedown: MouseEventHandler<HTMLElement> = (event) => event.preventDefault();
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		filter.clear({ disabled: disabledProp }, event);
		const input = filter.inputElement;
		if (isHTMLElement(input)) {
			input.focus({ preventScroll: true });
		}
	};
</script>

{#if filter.query.shown !== ""}
	<Part
		tag="button"
		bind:ref
		{state}
		tabindex={-1}
		aria-hidden="true"
		{onmousedown}
		{onclick}
		user={rest}
		after={button.after}
	/>
{/if}
