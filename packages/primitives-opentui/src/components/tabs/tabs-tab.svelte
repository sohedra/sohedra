<!--
  @component
  An individual interactive tab that toggles the corresponding panel. Renders a `<box>` element.
-->
<script lang="ts">
	import {
		createChangeEventDetails,
		partId,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { TabsTabStore } from "@sohedra/primitives-core/tabs";

	import { useButton, type PressEvent } from "../../foundation/button/index.js";
	import { attachRovingItem, useRovingFocusItem } from "../../foundation/composite/index.js";
	import { useFieldsetButton } from "../../foundation/form/index.js";
	import { Part, usePlatform, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { TabsListContext } from "./tabs-context.js";
	import type { TabsRootChangeEventDetails, TabsTabProps } from "./tabs-types.js";

	// 1. Props
	let { value, disabled, id: idProp, ref = $bindable(null), ...rest }: TabsTabProps = $props();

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
	// A disabled tab stays focusable, but as in a browser not one that a fieldset disables.
	const fieldset = useFieldsetButton();
	const isDisabled = $derived(tab.disabled || fieldset.disabled);
	const button = useButton(() => ({
		disabled: isDisabled,
		focusableWhenDisabled: !fieldset.disabled,
		onPressStart: tab.pressStarted,
		onPressEnd: tab.pressEnded,
	}));

	// 4. Own wiring
	// The tab's list has this id for the tab while it is mounted.
	$effect(() => tab.renderedId.claim({}, id));

	const details = (event: PressEvent | undefined): TabsRootChangeEventDetails =>
		createChangeEventDetails<typeof REASONS.none, { activationDirection: "none" }, OpenTUITypes>(
			REASONS.none,
			event,
			undefined,
			{ activationDirection: "none" },
		);

	const onPress = (event: PressEvent) => tab.click(details(event));
</script>

<Part
	bind:ref
	state={{ ...tab.state, disabled: isDisabled }}
	{id}
	{onPress}
	onKeyDown={tab.keyDown}
	{@attach attachRovingItem(item)}
	user={rest}
	after={button.after}
/>
