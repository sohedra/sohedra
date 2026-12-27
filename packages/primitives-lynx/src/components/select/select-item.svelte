<!--
  @component
  An individual option in the select's popup. Renders a `<view>` element.
-->
<script lang="ts">
	import { makeEventPreventable } from "@sohedra/primitives-core/foundation/kernel";
	import { SelectItemStore } from "@sohedra/primitives-core/select";
	import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import {
		attachmentProps,
		isPhone,
		keyFactsOf,
		mergePropsN,
		Part,
		type LynxTypes,
	} from "../../foundation/kernel/index.js";
	import { useListItem } from "../../foundation/list/index.js";
	import { SelectItemContext, SelectRootContext } from "./select-context.js";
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
	const item = new SelectItemStore<LynxTypes>(() => ({ value, disabled }), { select });
	SelectItemContext.set(item);

	// 3. Shared behaviours
	const listItem = useListItem(
		select,
		() => ({ disabled: item.disabled, label, tabIndex: item.tabIndex }),
		{ entry: item.entry },
	);
	const button = useButton(() => ({
		disabled: item.disabled,
		focusableWhenDisabled: true,
		composite: true,
		selected: item.selected,
	}));

	// 4. Own wiring
	const keyDown = selectKeyDown(select);
	const onkeydown = (event: LynxKeyEvent) => {
		// A Space typed while typing a name doesn't press the item.
		if (item.keyDown(keyFactsOf(event).key)) makeEventPreventable(event).preventSohedraHandler();
		keyDown(event);
	};
	function ontap(event: PressEvent) {
		const isKey = event.type === "keydown";
		// The whole press was on the item.
		if (!isKey) item.pressStarted(isPhone() ? "touch" : "mouse");
		item.press({ virtual: isKey, pointer: !isKey, keyboardClick: isKey }, event);
	}
	const own = mergePropsN([
		listItem.props,
		// A phone sends the page no key.
		isPhone() ? {} : { onkeydown },
		{ ontap },
		attachmentProps(listItem.attach),
	]);
</script>

<Part
	bind:ref
	state={item.state}
	accessibility-label={label}
	{...own}
	user={rest}
	after={button.after}
/>
