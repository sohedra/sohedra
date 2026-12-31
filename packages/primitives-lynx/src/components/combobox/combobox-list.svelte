<!--
  @component
  A list container for the items, which scrolls a long list. Renders a `<scroll-view>` element.
-->
<script lang="ts">
	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
	import { useListReveal } from "../../foundation/list/index.js";
	import { ComboboxPositionerContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxListProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxListProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.List");
	const positioner = ComboboxPositionerContext.getOr(null);

	// 3. Shared behaviours
	const reveal = useListReveal(() => ({
		hasSelected: combobox.hasSelectedValue && positioner !== null,
		isPlaced: positioner?.position.isPositioned ?? true,
		selectedElement() {
			const { activeIndex, collection, inputQuery } = combobox;
			// What is typed starts the list from the top.
			const isBrowsing = activeIndex !== null && !inputQuery.changedAfterOpen;
			return isBrowsing ? collection.elementAt(activeIndex) : null;
		},
	}));

	// 4. Own wiring
	// The list, and without a Positioner (inline) the positioned element itself.
	const attachment = attachmentProps((element) => {
		const { elements, popup } = combobox;
		elements.setList(element);
		if (!positioner) {
			popup.setPositionerElement(element);
		}
		return () => {
			elements.setList(null);
			if (!positioner) {
				popup.setPositionerElement(null);
			}
		};
	});
</script>

<!-- A press leaves the input its focus, also in a list without a popup. -->
<Part
	tag="scroll-view"
	bind:ref
	ignore-focus
	state={combobox.listState}
	{...reveal.props}
	{...attachment}
	user={rest}
/>
