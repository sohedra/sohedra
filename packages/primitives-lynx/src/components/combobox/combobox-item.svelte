<!--
  @component
  An individual item in the list. Renders a `<view>` element.
-->
<script lang="ts">
	import { ComboboxItemStore } from "@sohedra/primitives-core/combobox";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import {
		attachmentProps,
		mergePropsN,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { useItemPress, useListItem, useListItemMouse } from "../../foundation/list/index.js";
	import { ComboboxItemContext, ComboboxRootContext } from "./combobox-context.js";
	import type { ComboboxItemProps } from "./combobox-types.js";

	// 1. Props
	let {
		value = null,
		index,
		disabled = false,
		ref = $bindable(null),
		...rest
	}: ComboboxItemProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Item");
	const item = new ComboboxItemStore<LynxTypes>(() => ({ value, disabled, index }), {
		combobox,
		press: combobox.itemPress,
	});
	ComboboxItemContext.set(item);

	// 3. Shared behaviours
	const listItem = useListItem(
		combobox,
		() => ({ disabled: item.disabled, label: undefined, tabIndex: -1 }),
		{ entry: item.entry },
	);
	const itemPress = useItemPress(() => ({ disabled: item.disabled }));
	const button = useButton(() => ({
		disabled: item.disabled,
		focusableWhenDisabled: true,
		composite: true,
		selected: item.selected,
	}));

	// 4. Own wiring
	// The input keeps focus: Enter in it presses the highlighted item.
	const own = mergePropsN([
		listItem.props,
		useListItemMouse(combobox, item.entry),
		{ ontap: (event: PressEvent) => void item.press(event, null) },
		attachmentProps(listItem.attach, itemPress.attach),
	]);
</script>

<Part
	bind:ref
	state={item.state}
	{...own}
	user={rest}
	after={[itemPress.after, button.after, { focusable: false }]}
/>
