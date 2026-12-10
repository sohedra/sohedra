<!--
  @component
  An individual interactive tab button that toggles the corresponding panel. Renders a `<button>`
  element.
-->
<script lang="ts">
	import { partId, REASONS, sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { TabsTabStore } from "@sohedra/primitives-core/tabs";
	import type {
		FocusEventHandler,
		KeyboardEventHandler,
		MouseEventHandler,
		PointerEventHandler,
	} from "svelte/elements";
	import { on } from "svelte/events";

	import { useButton } from "../../foundation/button/index.js";
	import { ACTIVE_COMPOSITE_ITEM } from "../../foundation/collection/index.js";
	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import {
		activeElement,
		attachmentProps,
		attachRenderedId,
		contains,
		createChangeEventDetails,
		mergePropsN,
		ownerDocument,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { tabsStateMapping } from "./tabs-attributes.js";
	import { TabsListContext } from "./tabs-context.js";
	import type { TabsRootChangeEventDetails, TabsTabProps } from "./tabs-types.js";

	// 1. Props
	let {
		value,
		disabled,
		nativeButton = true,
		id,
		ref = $bindable(null),
		...rest
	}: TabsTabProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const list = TabsListContext.get("Tabs.Tab");
	const tab = new TabsTabStore<WebTypes>(
		() => ({ value, disabled, id: partId(id, sohedraId(uid)) }),
		{
			list,
			highlightSource: () => {
				const listElement = list.element;
				const focused = listElement ? activeElement(ownerDocument(listElement)) : null;
				return {
					focusWithinList:
						listElement !== null && focused !== null && contains(listElement, focused),
				};
			},
		},
	);
	tab.connect();

	// 3. Shared behaviours
	const item = useRovingFocusItem({ roving: list.roving, entry: tab.entry });
	// A disabled tab stays focusable.
	const button = useButton(() => ({
		disabled: tab.disabled,
		native: nativeButton,
		focusableWhenDisabled: true,
	}));

	// 4. Own wiring
	const details = (event: Event): TabsRootChangeEventDetails =>
		createChangeEventDetails(REASONS.none, event, undefined, {
			activationDirection: "none" as const,
		});

	// A secondary-button click (Firefox dispatches them) never activates.
	const onclick: MouseEventHandler<HTMLElement> = (event) => {
		if (event.button !== 2) {
			tab.click(details(event));
		}
	};

	const onfocus: FocusEventHandler<HTMLElement> = (event) => {
		tab.focus(details(event));
	};

	// A press is tracked until it ends anywhere in the document, so a secondary press doesn't leave
	// the tab in the pressing state.
	const onpointerdown: PointerEventHandler<HTMLElement> = (event) => {
		if (!tab.pressStarted(event.button)) {
			return;
		}
		const doc = ownerDocument(event.currentTarget);
		const end = () => {
			tab.pressEnded();
			offUp();
			offCancel();
		};
		const offUp = on(doc, "pointerup", end);
		const offCancel = on(doc, "pointercancel", end);
	};

	const onkeydowncapture: KeyboardEventHandler<HTMLElement> = () => {
		tab.keyDown();
	};

	// The panel's `aria-labelledby` names the id the tab renders with.
	const claimRenderedId = attachmentProps(
		attachRenderedId((renderedId) =>
			renderedId ? tab.renderedId.claim({}, renderedId) : undefined,
		),
	);

	// The roving item's focus tracking comes first; the tab's tab index also covers the server
	// render, before the item registers.
	const own = $derived(
		mergePropsN([
			item.props,
			{
				tabindex: tab.tabIndex,
				role: "tab",
				"aria-controls": tab.panelId,
				"aria-selected": tab.active,
				id: tab.id,
				onclick,
				onfocus,
				onpointerdown,
				onkeydowncapture,
				[ACTIVE_COMPOSITE_ITEM]: tab.active ? "" : undefined,
			},
			claimRenderedId,
		]),
	);
</script>

<Part
	tag="button"
	bind:ref
	state={tab.state}
	attrs={tabsStateMapping}
	{...own}
	user={rest}
	after={button.after}
/>
