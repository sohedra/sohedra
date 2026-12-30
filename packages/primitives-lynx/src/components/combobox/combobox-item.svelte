<!--
  @component
  An individual item in the list. Renders a `<view>` element.
-->
<script module lang="ts">
	/** A mouse's second button, in every app: the main one's number differs from app to app. */
	const SECONDARY_BUTTON = 2;
</script>

<script lang="ts">
	import { ComboboxItemStore } from "@sohedra/primitives-core/combobox";
	import type { LynxMouseEvent } from "@sohedra/svelte-lynx";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import {
		attachmentProps,
		isPhone,
		mergePropsN,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import {
		tapItem,
		useItemPress,
		useListItem,
		useListItemMouse,
	} from "../../foundation/list/index.js";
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
		// Lynx doesn't say which text an element shows.
		() => ({ disabled: item.disabled, label: combobox.items.label(value), tabIndex: -1 }),
		{ entry: item.entry },
	);
	const itemPress = useItemPress(() => ({ disabled: item.disabled }));
	const button = useButton(() => ({
		disabled: item.disabled,
		selected: item.selected,
		tabStop: false,
	}));

	// 4. Own wiring
	const mouse = {
		onmousedown: () => item.pressStarted(),
		/** A press that began elsewhere, as on the trigger, takes the item it is released on. */
		onmouseup(event: LynxMouseEvent) {
			const { element } = item.entry;
			const isDragged = combobox.itemPress.takePressedItem() !== element;
			if (element && isDragged && item.highlighted && event.button !== SECONDARY_BUTTON) {
				tapItem(element, event);
			}
		},
	};
	// The input keeps focus: Enter in it presses the highlighted item.
	const own = mergePropsN([
		listItem.props,
		useListItemMouse(combobox, item.entry),
		// A phone has no mouse.
		isPhone() ? {} : mouse,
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
