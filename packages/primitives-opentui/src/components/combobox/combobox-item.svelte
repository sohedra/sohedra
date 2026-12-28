<!--
  @component
  An individual item in the list. Renders a `<box>` element.
-->
<script lang="ts">
	import type { MouseEvent } from "@opentui/core";
	import { ComboboxItemStore } from "@sohedra/primitives-core/combobox";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import {
		attachmentProps,
		mergePropsN,
		Part,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { useItemPress, useListItem } from "../../foundation/list/index.js";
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
	const item = new ComboboxItemStore<OpenTUITypes>(() => ({ value, disabled, index }), {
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
	}));

	// 4. Own wiring
	// The input keeps focus: Enter in it presses the highlighted item.
	const own = mergePropsN([
		listItem.props,
		{
			onPress: (event: PressEvent) => void item.press(event, null),
			onMouseDown: (event: MouseEvent) => event.button === 0 && item.pressStarted(),
			// Also for a press that was dragged here from another item.
			onMouseUp: (event: MouseEvent) => item.released(event, { primary: event.button === 0 }),
		},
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
