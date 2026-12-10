<!--
  @component
  A container for the chips in a multiselectable input. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { ComboboxChipsState } from "./combobox-types.js";

	const STATE: ComboboxChipsState = {};
</script>

<script lang="ts">
	import { CollectionStore } from "@sohedra/primitives-core/foundation/collection";
	import type { MouseEventHandler } from "svelte/elements";

	import { attachRef, Part, webPlatform, type WebTypes } from "../../foundation/kernel/index.js";
	import { ComboboxChipsContext, ComboboxRootContext } from "./combobox-context.js";
	import { pressAroundInput } from "./combobox-input-press.js";
	import type { ComboboxChipsProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxChipsProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Chips");
	// The chips, in document order, for the arrow keys between them.
	const chips = new CollectionStore<WebTypes>({ order: webPlatform.order });
	chips.connect();
	ComboboxChipsContext.set(chips);

	// 4. Own wiring
	// A press beside the chips focuses the input and opens the popup.
	const onmousedown: MouseEventHandler<HTMLElement> = (event) => pressAroundInput(combobox, event);

	const attachChips = attachRef<HTMLElement>(
		(element) => combobox.elements.setChips(element),
		() => combobox.elements.chips as HTMLElement | null,
	);
</script>

<!-- NVDA stays in focus mode for arrow keys inside a toolbar only. -->
<Part
	tag="div"
	bind:ref
	state={STATE}
	role={combobox.hasSelectedValue && combobox.mode === "multiple" ? "toolbar" : undefined}
	{onmousedown}
	{@attach attachChips}
	user={rest}
/>
