<!--
  @component
  An individual interactive tab that toggles the corresponding panel. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent } from "@opentui/core";
	import {
		createChangeEventDetails,
		partId,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { TabsTabStore } from "@sohedra/primitives-core/tabs";

	import { useButton } from "../../foundation/button/index.js";
	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import { usePlatform, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { TabsListContext } from "./tabs-context.js";
	import type { TabsRootChangeEventDetails, TabsTabProps } from "./tabs-types.js";

	// 1. Props
	let { value, disabled, id: idProp, children, ...rest }: TabsTabProps = $props();

	const uid = $props.id();
	const id = $derived(partId(idProp, sohedraId(uid)));

	// 2. Store and context
	const list = TabsListContext.get("Tabs.Tab");
	const tab = new TabsTabStore<OpenTUITypes>(() => ({ value, disabled, id }), {
		list,
		focus: usePlatform().focus.record,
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
		onPress: (event) => tab.click(details(event)),
		onPressStart: tab.pressStarted,
		onPressEnd: tab.pressEnded,
	}));

	// 4. Own wiring
	// The tab's list has this id for the tab while it is mounted.
	$effect(() => tab.renderedId.claim({}, id));

	const details = (event: KeyEvent | MouseEvent | undefined): TabsRootChangeEventDetails =>
		createChangeEventDetails<typeof REASONS.none, { activationDirection: "none" }, OpenTUITypes>(
			REASONS.none,
			event,
			undefined,
			{ activationDirection: "none" },
		);

	// A key that presses the tab doesn't also move focus.
	function onKeyDown(key: KeyEvent) {
		tab.keyDown();
		button.props.onKeyDown(key);
		if (!key.defaultPrevented) item.props.onKeyDown(key);
	}
</script>

<box {...rest} {...button.props} {id} {onKeyDown} {@attach item.attach}
	>{@render children?.({ state: tab.state })}</box
>
