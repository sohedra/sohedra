<!--
  @component
  An individual item in the list. Renders a `<div>` element.
-->
<script lang="ts">
	import { ComboboxItemStore } from "@sohedra/primitives-core/combobox";
	import type { MouseEventHandler, PointerEventHandler } from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import {
		closest,
		getTarget,
		mergePropsN,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { useListItem } from "../../foundation/list/index.js";
	import {
		ComboboxItemContext,
		ComboboxRootContext,
		ComboboxRowContext,
	} from "./combobox-context.js";
	import type { ComboboxItemProps } from "./combobox-types.js";

	// 1. Props
	let {
		value = null,
		index,
		disabled = false,
		nativeButton = false,
		ref = $bindable(null),
		...rest
	}: ComboboxItemProps = $props();

	// 2. Store and context
	const combobox = ComboboxRootContext.get("Combobox.Item");
	const item = new ComboboxItemStore<WebTypes>(() => ({ value, disabled, index }), {
		combobox,
		press: combobox.itemPress,
	});
	ComboboxItemContext.set(item);
	const inRow = ComboboxRowContext.getOr(null) !== null;

	// 3. Shared behaviours
	// The item's registration with the list, and the pointer moves that move the highlight; the
	// input keeps focus, so an item's focus doesn't move it.
	const listItem = useListItem(combobox, () => ({ label: undefined }), { entry: item.entry });
	const { onfocus: _onfocus, ...listItemProps } = listItem.props;
	const button = useButton(() => ({
		disabled: item.disabled,
		native: nativeButton,
		focusableWhenDisabled: true,
		composite: true,
	}));

	// 4. Own wiring
	// An item that took focus would take it from the input; only the primary pointer gets the
	// compatibility `mouseup` a drag's release is told apart by.
	const onpointerdowncapture: PointerEventHandler<HTMLElement> = (event) => {
		if (event.isPrimary) {
			item.pressStarted();
		}
		event.preventDefault();
	};
	// iOS Safari may send a `mousedown` without a `pointerdown` for a tap.
	const onmousedown: MouseEventHandler<HTMLElement> = (event) => event.preventDefault();
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		const href = closest(getTarget(event) as Element | null, "a")?.getAttribute("href") ?? null;
		item.press(event, href);
	};
	// A drag that began elsewhere and is released on the highlighted item selects it.
	const onmouseup: MouseEventHandler<HTMLElement> = (event) =>
		item.released(event, { primary: event.button === 0 });

	// The list's handlers and the item's own handle the same events, so they are merged here, in
	// this order. The id is the input's `aria-activedescendant`.
	const own = $derived(
		mergePropsN([
			listItemProps,
			{ onpointerdowncapture, onmousedown, onclick, onmouseup },
			{ id: item.index !== -1 ? `${combobox.id}-${item.index}` : undefined },
		]),
	);
</script>

<Part
	tag="div"
	bind:ref
	state={item.state}
	{...own}
	role={inRow ? "gridcell" : "option"}
	aria-selected={item.selectable ? item.selected : undefined}
	tabindex={undefined}
	user={rest}
	after={button.after}
/>
