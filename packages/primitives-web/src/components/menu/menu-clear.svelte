<!--
  @component
  Clears the query of the filterable menu. Renders a `<button>` element when the input has text.
-->
<script lang="ts">
	import type { MenuClearState } from "@sohedra/primitives-core/menu";
	import type { MouseEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import { isHTMLElement, Part } from "../../foundation/kernel/index.js";
	import type { MenuClearProps } from "./menu-filter-types.js";
	import { useMenuFilterPart } from "./menu-filter.svelte.js";

	// 1. Props
	let {
		disabled: disabledProp = false,
		nativeButton = true,
		ref = $bindable(null),
		...rest
	}: MenuClearProps = $props();

	// 2. Store and context
	const { filter } = useMenuFilterPart("Clear");
	const disabled = $derived(filter.clearDisabled(disabledProp));

	// 3. Shared behaviours
	const button = useButton(() => ({ disabled, native: nativeButton }));

	// 4. Own wiring
	const clearState: MenuClearState = $derived({ disabled });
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
		state={clearState}
		tabindex={-1}
		aria-hidden="true"
		{onmousedown}
		{onclick}
		user={rest}
		after={button.after}
	/>
{/if}
