<!--
  @component
  An individual option in the select's popup. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent, Renderable } from "@opentui/core";
	import { makeEventPreventable } from "@sohedra/primitives-core/foundation/kernel";
	import { SelectItemStore } from "@sohedra/primitives-core/select";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { textOf } from "../../foundation/collection/index.js";
	import { useFilterItem } from "../../foundation/filter/index.js";
	import {
		attachmentProps,
		keyFactsOf,
		mergePropsN,
		Part,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { pressItem, useItemPress, useListItem } from "../../foundation/list/index.js";
	import { SelectGroupContext, SelectItemContext, SelectRootContext } from "./select-context.js";
	import { selectDragProps } from "./select-drag.js";
	import { selectKeyDown } from "./select-keys.js";
	import type { SelectItemProps } from "./select-types.js";

	// 1. Props
	let {
		value = null,
		label,
		disabled = false,
		ref = $bindable(null),
		...rest
	}: SelectItemProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Item");
	const item = new SelectItemStore<OpenTUITypes>(() => ({ value, disabled }), { select });
	SelectItemContext.set(item);

	// 3. Shared behaviours
	/** What Select.ItemText shows: an indicator beside it is no part of the item's name. */
	const shownText = () => {
		// Boundary: an attached element has its renderable.
		const text = (item.textElement?.renderable ?? null) as Renderable | null;
		return text ? textOf(text) : undefined;
	};
	const listItem = useListItem(
		select,
		() => ({ disabled: item.disabled, label: label ?? shownText(), tabIndex: item.tabIndex }),
		{ entry: item.entry },
	);
	const button = useButton(() => ({
		disabled: item.disabled,
		focusableWhenDisabled: true,
		composite: true,
	}));

	const itemPress = useItemPress(() => ({ disabled: item.disabled }));

	// 4. Own wiring
	// A filterable select's input has focus: Enter in it presses the highlighted item.
	const { filter } = select;
	const kept = useFilterItem(filter?.matches, {
		text: () => label ?? shownText(),
		group: SelectGroupContext.getOr(null),
	});
	const keyDown = selectKeyDown(select);
	const onKeyDown = (event: KeyEvent) => {
		// A Space typed while typing a name doesn't press the item.
		if (item.keyDown(keyFactsOf(event).key)) makeEventPreventable(event).preventSohedraHandler();
		keyDown(event);
	};
	function onPress(event: PressEvent) {
		const isKey = "name" in event;
		// The whole press was on the item.
		if (!isKey) item.pressStarted("mouse");
		item.press({ virtual: isKey, pointer: !isKey, keyboardClick: isKey }, event);
	}
	/** A press that began on the trigger or on another item was released on this one: it is a click. */
	function onMouseDrop(event: MouseEvent) {
		const { element } = item.entry;
		if (!element || !item.released()) return;
		element.focus();
		pressItem(element, event);
		item.releaseHandled();
	}
	const own = mergePropsN([
		listItem.props,
		selectDragProps(select),
		{ onKeyDown: filter ? undefined : onKeyDown, onMouseDrop, onPress },
		attachmentProps(listItem.attach, itemPress.attach),
	]);
</script>

{#if kept.isMatched}
	<Part
		bind:ref
		state={item.state}
		{...own}
		user={rest}
		after={[itemPress.after, button.after, filter ? { focusable: false } : undefined]}
	/>
{/if}
