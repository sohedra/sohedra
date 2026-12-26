<!--
  @component
  An individual interactive tab that toggles the corresponding panel. Renders a `<view>` element.
-->
<script lang="ts">
	import {
		createChangeEventDetails,
		partId,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { TabsTabStore } from "@sohedra/primitives-core/tabs";
	import type { LynxKeyEvent } from "@sohedra/svelte-lynx";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import { keepLayout, lynxPlatform, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { tabsStateMapping } from "./tabs-attributes.js";
	import { TabsListContext } from "./tabs-context.js";
	import type { TabsRootChangeEventDetails, TabsTabProps } from "./tabs-types.js";

	// 1. Props
	let { value, disabled, id: idProp, ref = $bindable(null), ...rest }: TabsTabProps = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const list = TabsListContext.get("Tabs.Tab");
	const tab = new TabsTabStore<LynxTypes>(() => ({ value, disabled, id }), {
		list,
		focus: lynxPlatform.focus.record,
	});
	tab.connect();

	// 3. Shared behaviours
	const item = useRovingFocusItem({ roving: list.roving, entry: tab.entry }, () => ({
		disabled: tab.disabled,
		label: undefined,
		active: tab.active,
		onFocus: () => tab.focus(details(undefined)),
	}));
	// A disabled tab stays focusable.
	const button = useButton(() => ({
		disabled: tab.disabled,
		focusableWhenDisabled: true,
		selected: tab.active,
	}));

	// 4. Own wiring
	// The tab's list has this id for the tab while it is mounted.
	$effect(() => tab.renderedId.claim({}, id));

	const details = (event: PressEvent | undefined): TabsRootChangeEventDetails =>
		createChangeEventDetails<typeof REASONS.none, { activationDirection: "none" }, LynxTypes>(
			REASONS.none,
			event,
			undefined,
			{ activationDirection: "none" },
		);

	const ontap = (event: PressEvent) => tab.click(details(event));

	// The arrows, Home and End move focus.
	function onkeydown(event: LynxKeyEvent) {
		tab.keyDown();
		item.props.onkeydown?.(event);
	}
</script>

<Part
	bind:ref
	state={tab.state}
	attrs={tabsStateMapping}
	{...item.props}
	{id}
	{ontap}
	{onkeydown}
	onlayoutchange={keepLayout}
	{@attach item.attach}
	user={rest}
	after={button.after}
/>
