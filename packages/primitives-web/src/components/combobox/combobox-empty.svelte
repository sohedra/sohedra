<!--
  @component
  Renders its children only when the list is empty. Requires the `items` prop on the root
  component. Announces changes politely to screen readers, its first message included. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { ComboboxEmptyState } from "./combobox-types.js";

	const STATE: ComboboxEmptyState = {};
</script>

<script lang="ts">
	import { attachLiveRegionMarker, attachRef, Part } from "../../foundation/kernel/index.js";
	import { ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxEmptyProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), children, ...rest }: ComboboxEmptyProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Empty");

	// 4. Own wiring
	// The combobox reads whether the list has an empty message (Escape then stays here).
	const attachEmpty = attachRef<HTMLElement>(
		(element) => combobox.elements.setEmpty(element),
		() => combobox.elements.empty as HTMLElement | null,
	);
</script>

<!-- The user's `children` while the list is empty, else nothing. -->
{#snippet content({
	state,
}: {
	state: ComboboxEmptyState;
})}{#if combobox.listEmpty}{@render children?.({ state })}{/if}{/snippet}

<Part
	tag="div"
	bind:ref
	state={STATE}
	role="status"
	aria-live="polite"
	aria-atomic="true"
	{@attach attachLiveRegionMarker}
	{@attach attachEmpty}
	user={rest}
	body={content}
/>
