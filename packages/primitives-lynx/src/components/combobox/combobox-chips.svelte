<!--
  @component
  A container for the chips in a multiselectable input. Renders a `<view>` element.
-->
<script module lang="ts">
	import type { ComboboxChipsState } from "@sohedra/primitives-core/combobox";

	const STATE: ComboboxChipsState = {};
</script>

<script lang="ts">
	import { OrderedItems } from "@sohedra/primitives-core/foundation/collection";

	import {
		attachmentProps,
		lynxPlatform,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { ComboboxChipsContext, ComboboxRootContext } from "./combobox-context.js";
	import { pressAroundInput } from "./combobox-input-press.js";
	import type { ComboboxChipsProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxChipsProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Chips");
	const chips = new OrderedItems<LynxTypes>({ order: lynxPlatform.order });
	chips.connect();
	ComboboxChipsContext.set(chips);

	// 4. Own wiring
	const attachment = attachmentProps((element) => {
		combobox.elements.setChips(element);
		return () => combobox.elements.setChips(null);
	});
</script>

<!-- A press beside the chips focuses the input and opens the popup. -->
<Part
	bind:ref
	state={STATE}
	ignore-focus
	ontap={(event) => pressAroundInput(combobox, event)}
	{...attachment}
	user={rest}
/>
