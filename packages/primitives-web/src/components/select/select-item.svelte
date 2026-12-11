<!--
  @component
  An individual option in the select popup. Renders a `<div>` element.
-->
<script lang="ts">
	import { REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { SelectItemStore } from "@sohedra/primitives-core/select";
	import type {
		KeyboardEventHandler,
		MouseEventHandler,
		PointerEventHandler,
	} from "svelte/elements";

	import { useButton } from "../../foundation/button/index.js";
	import {
		getPointerType,
		isVirtualClick,
		mergePropsN,
		ownerWindow,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { useListItem } from "../../foundation/list/index.js";
	import { SelectGroupContext, SelectItemContext, SelectRootContext } from "./select-context.js";
	import type { SelectItemProps } from "./select-types.js";

	// 1. Props
	let {
		value = null,
		label,
		disabled = false,
		nativeButton = false,
		ref = $bindable(null),
		...rest
	}: SelectItemProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Item");
	const item = new SelectItemStore<WebTypes>(() => ({ value, disabled }), { select });
	SelectItemContext.set(item);
	const group = SelectGroupContext.getOr(null);

	// 3. Shared behaviours
	// The item's registration with the select's list, and the focus and pointer moves that move
	// the highlight.
	const listItem = useListItem(
		select,
		() => ({ label: label ?? (item.textElement as HTMLElement | null)?.textContent ?? undefined }),
		{ entry: item.entry },
	);
	const button = useButton(() => ({
		disabled: item.disabled,
		native: nativeButton,
		focusableWhenDisabled: true,
		composite: true,
	}));

	// 4. Own wiring
	// In a filterable select the item renders while the query keeps it: it joins the matches with
	// its label, else the text it renders, which is kept while it is filtered out.
	const filter = select.filter;
	const facts = { text: () => label ?? ref?.textContent ?? undefined, group };
	if (filter) {
		// Keeps the item in the filter's matches while it is mounted.
		$effect(() => filter.matches.join(facts));
	}
	const visible = $derived(filter === null || filter.matches.isVisible(facts));
	// The input holds focus: the item is never in the tab order, a press doesn't move focus, and it
	// has an id for the input's `aria-activedescendant`.
	const filterProps = filter && {
		id: sohedraId(uid),
		tabindex: -1,
		onmousedown: (event: MouseEvent) => event.preventDefault(),
	};

	const onkeydown: KeyboardEventHandler<HTMLElement> = (event) => {
		// A Space typed into a typeahead session doesn't press the item.
		if (item.keyDown(event.key)) {
			event.preventDefault();
		}
	};
	const onpointerenter: PointerEventHandler<HTMLElement> = (event) =>
		item.pointerEntered(getPointerType(event));
	const onpointermove: PointerEventHandler<HTMLElement> = (event) => {
		if (event.pointerType === "mouse" && event.buttons === 1) {
			item.dragged(event.movementY);
		}
	};
	const onpointerdown: PointerEventHandler<HTMLElement> = (event) =>
		item.pressStarted(getPointerType(event));
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		item.press(
			{
				virtual: isVirtualClick(event),
				pointer: "pointerType" in event,
				keyboardClick: event.detail === 0,
			},
			event,
		);
	};
	// A press that began on the trigger and ends here selects once the select allows it. The
	// release has no press on the item to focus it, so it takes focus before it is clicked, with a
	// mouse click (`detail` 1) so the close keeps its transitions.
	const onmouseup: MouseEventHandler<HTMLElement> = (event) => {
		if (item.released()) {
			const element = event.currentTarget;
			if (!filter) {
				element.focus({ preventScroll: true });
			}
			const { altKey, ctrlKey, metaKey, shiftKey } = event;
			const init = { bubbles: true, cancelable: true, detail: 1, pointerType: "mouse" };
			const PointerEventConstructor = ownerWindow(element).PointerEvent;
			element.dispatchEvent(
				new PointerEventConstructor("click", { ...init, altKey, ctrlKey, metaKey, shiftKey }),
			);
			item.releaseHandled();
		}
	};

	// The list's handlers and the item's own handle the same events, so they are merged here, in
	// this order; `Part` merges the user's props over them.
	const own = $derived(
		mergePropsN([
			listItem.props,
			{ onkeydown, onclick, onpointerenter, onpointermove, onpointerdown, onmouseup },
		]),
	);
</script>

{#if visible}
	<Part
		tag="div"
		bind:ref
		state={item.state}
		{...own}
		role="option"
		aria-selected={item.selected}
		tabindex={item.tabIndex}
		user={rest}
		after={filterProps ? [button.after, filterProps] : button.after}
	/>
{/if}
