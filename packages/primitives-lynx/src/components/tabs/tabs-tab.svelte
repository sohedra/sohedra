<!--
  @component
  An individual interactive tab that toggles the corresponding panel. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxNode, LynxTouchEvent } from "@sohedra/lynx/elements";
	import {
		createChangeEventDetails,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { TabsTabStore } from "@sohedra/primitives-core/tabs";

	import { keepLayout, lynxPlatform, type LynxTypes } from "../../foundation/kernel/index.js";
	import { TabsListContext } from "./tabs-context.js";
	import type { TabsRootChangeEventDetails, TabsTabProps } from "./tabs-types.js";

	// 1. Props
	let { value, disabled, children, ...rest }: TabsTabProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const list = TabsListContext.get("Tabs.Tab");
	const tab = new TabsTabStore<LynxTypes>(() => ({ value, disabled, id: sohedraId(uid) }), {
		list,
		focus: lynxPlatform.focus.record,
	});
	tab.connect();

	// 4. Own wiring
	function ontap(event: LynxTouchEvent) {
		const details: TabsRootChangeEventDetails = createChangeEventDetails<
			typeof REASONS.none,
			{ activationDirection: "none" },
			LynxTypes
		>(REASONS.none, event, undefined, { activationDirection: "none" });
		tab.click(details);
	}

	function attach(node: LynxNode) {
		// The tab stays registered while attached, again whenever its metadata changes.
		$effect(() =>
			tab.entry.register(node, () => ({
				hidden: false,
				disabled: tab.disabled,
				nativelyDisabled: false,
				label: undefined,
				active: tab.active,
			})),
		);
	}
</script>

<view
	{...rest}
	accessibility-element={true}
	accessibility-traits={tab.disabled ? "disabled" : tab.active ? "selected" : "button"}
	{ontap}
	onlayoutchange={keepLayout}
	{@attach attach}>{@render children?.({ state: tab.state })}</view
>
