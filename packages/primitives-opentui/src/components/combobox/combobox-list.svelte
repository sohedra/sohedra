<!--
  @component
  A list container for the items, which scrolls a long list. Renders a `<scrollbox>` element.
-->
<script lang="ts">
	import { attachmentProps, Part, usePlatform } from "../../foundation/kernel/index.js";
	import { GIVES_WAY, terminalListFocus } from "../../foundation/list/index.js";
	import { ComboboxPositionerContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxListProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ComboboxListProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.List");
	const positioner = ComboboxPositionerContext.getOr(null);

	// 4. Own wiring
	const { scheduler } = usePlatform();
	// The list's place at its selected item once the popup has its height, until something is typed.
	$effect(() => {
		if (!positioner?.position.isPositioned || combobox.inputQuery.changedAfterOpen) return;
		return scheduler.frame(() => {
			const { activeIndex, collection } = combobox;
			const item = activeIndex === null ? null : collection.elementAt(activeIndex);
			if (item) terminalListFocus.scrollItem(item);
		});
	});
	// The list, and without a Positioner (inline) the positioned element itself.
	const attachment = attachmentProps((element) => {
		const { elements, popup } = combobox;
		elements.setList(element);
		if (!positioner) popup.setPositionerElement(element);
		return () => {
			elements.setList(null);
			if (!positioner) popup.setPositionerElement(null);
		};
	});
</script>

<!-- As high as its items, up to the room there is: OpenTUI shrinks no box that has a width. A press on it
     leaves focus with the input. -->
<Part
	tag="scrollbox"
	bind:ref
	state={combobox.listState}
	focusable={false}
	flexShrink={GIVES_WAY}
	onMouseDown={(event) => event.preventDefault()}
	{...attachment}
	user={rest}
/>
