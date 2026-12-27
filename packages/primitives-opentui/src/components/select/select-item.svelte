<!--
  @component
  An individual option in the select's popup. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, Renderable } from "@opentui/core";
	import { makeEventPreventable } from "@sohedra/primitives-core/foundation/kernel";
	import { SelectItemStore } from "@sohedra/primitives-core/select";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { textOf } from "../../foundation/collection/index.js";
	import {
		attachmentProps,
		keyFactsOf,
		mergePropsN,
		Part,
		type OpenTUITypes,
	} from "../../foundation/kernel/index.js";
	import { useItemPress, useListItem } from "../../foundation/list/index.js";
	import { SelectGroupContext, SelectItemContext, SelectRootContext } from "./select-context.js";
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
	// In a filterable select the item renders while the query keeps it, by its name, which is kept while it
	// is filtered out. The input has focus: Enter in it presses the highlighted item.
	const { filter } = select;
	const facts = { text: () => label ?? shownText(), group: SelectGroupContext.getOr(null) };
	if (filter) {
		// Keeps the item in the filter's matches while it is mounted.
		$effect(() => filter.matches.join(facts));
	}
	const isVisible = $derived(filter === null || filter.matches.isVisible(facts));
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
	const own = mergePropsN([
		listItem.props,
		{ onKeyDown: filter ? undefined : onKeyDown, onPress },
		attachmentProps(listItem.attach, itemPress.attach),
	]);
</script>

{#if isVisible}
	<Part
		bind:ref
		state={item.state}
		{...own}
		user={rest}
		after={filter ? [itemPress.after, button.after, { focusable: false }] : button.after}
	/>
{/if}
