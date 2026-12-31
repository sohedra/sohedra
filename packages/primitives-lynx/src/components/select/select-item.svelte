<!--
  @component
  An individual option in the select's popup. Renders a `<view>` element.
-->
<script lang="ts">
	import { makeEventPreventable } from "@sohedra/primitives-core/foundation/kernel";
	import { SelectItemStore } from "@sohedra/primitives-core/select";
	import type { LynxKeyEvent, LynxMouseEvent } from "@sohedra/svelte-lynx";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import {
		attachmentProps,
		isPhone,
		keyFactsOf,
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
	import { SelectGroupContext, SelectItemContext, SelectRootContext } from "./select-context.js";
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
	/** What typing and a filter find the item by: Lynx doesn't say which text an element shows. */
	const name = $derived(label ?? select.labelOf(value));
	const listItem = useListItem(
		select,
		() => ({ disabled: item.disabled, label: name, tabIndex: item.tabIndex }),
		{ entry: item.entry },
	);
	const button = useButton(() => ({
		disabled: item.disabled,
		focusableWhenDisabled: true,
		selected: item.selected,
	}));

	const itemPress = useItemPress(() => ({ disabled: item.disabled }));

	// 4. Own wiring
	// In a filterable select the item renders while the query keeps it, by its name, which is kept while it
	// is filtered out. The input has focus: Enter in it presses the highlighted item.
	const { filter } = select;
	const facts = { text: () => name, group: SelectGroupContext.getOr(null) };
	if (filter) {
		// Keeps the item in the filter's matches while it is mounted.
		$effect(() => filter.matches.join(facts));
	}
	const isVisible = $derived(filter === null || filter.matches.isVisible(facts));
	// The popup hears the key after the item.
	const onkeydown = (event: LynxKeyEvent) => {
		// A Space typed while typing a name doesn't press the item, nor does a key on a popup on its way out,
		// which has the focus until it is gone. It highlights nothing: the highlight may have gone on already.
		const isTyped = keyFactsOf(event).key === " " && select.typing;
		if (isTyped || !select.popup.open) {
			makeEventPreventable(event).preventSohedraHandler();
		}
	};
	function ontap(event: PressEvent) {
		const isKey = event.type === "keydown";
		// The whole press was on the item.
		if (!isKey) {
			item.pressStarted(isPhone() ? "touch" : "mouse");
		}
		item.press({ virtual: isKey, pointer: !isKey, keyboardClick: isKey }, event);
	}
	/** Where the mouse was last, down the page. */
	let mouseY = 0;
	const mouse = {
		onmouseenter: (event: LynxMouseEvent) => (mouseY = event.pageY),
		onmousemove(event: LynxMouseEvent) {
			// In some apps Lynx also tells of it with no button down.
			if (event.buttons !== 0) {
				item.dragged(event.pageY - mouseY);
			}
			mouseY = event.pageY;
		},
		onmousedown: () => item.pressStarted("mouse"),
		onmouseup(event: LynxMouseEvent) {
			if (!item.entry.element || !item.released()) return;
			tapItem(item.entry.element, event);
			item.releaseHandled();
		},
	};
	const own = mergePropsN([
		listItem.props,
		useListItemMouse(select, item.entry),
		// A phone sends the page no key, and has no mouse.
		isPhone() || filter ? {} : { onkeydown },
		isPhone() ? {} : mouse,
		{ ontap },
		attachmentProps(listItem.attach, itemPress.attach),
	]);
</script>

{#if isVisible}
	<Part
		bind:ref
		state={item.state}
		accessibility-label={label}
		{...own}
		user={rest}
		after={[itemPress.after, button.after, filter ? { focusable: false } : undefined]}
	/>
{/if}
