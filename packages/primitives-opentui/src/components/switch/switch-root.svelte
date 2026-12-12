<!--
  @component
  Represents the switch itself. Renders a `<box>` element.
-->
<script lang="ts">
	import type { KeyEvent, MouseEvent } from "@opentui/core";
	import {
		NULL_FIELD,
		NULL_FIELDSET,
		NULL_LABELABLE,
		type FieldRootView,
	} from "@sohedra/primitives-core/foundation/form";
	import {
		bound,
		createChangeEventDetails,
		REASONS,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { pressesOnKey } from "@sohedra/primitives-core/foundation/press";
	import { SwitchStore } from "@sohedra/primitives-core/switch";

	import type { OpenTUITypes } from "../../foundation/kernel/index.js";
	import { readPressKey } from "../../foundation/press/index.js";
	import { SwitchRootContext } from "./switch-context.js";
	import type { SwitchRootChangeEventDetails, SwitchRootProps } from "./switch-types.js";

	// 1. Props
	let {
		checked = $bindable(),
		defaultChecked,
		onCheckedChange,
		disabled,
		readOnly,
		required,
		children,
		...rest
	}: SwitchRootProps = $props();

	// 2. Store and context
	const sw = new SwitchStore<OpenTUITypes>(
		() => ({
			defaultChecked,
			onCheckedChange,
			disabled,
			readOnly,
			required,
			name: undefined,
			uncheckedValue: undefined,
		}),
		{
			checked: bound(
				() => checked,
				(next) => (checked = next),
			),
			// A terminal has no Field; core's null field holds no element, so it is the terminal's too.
			field: NULL_FIELD as FieldRootView<OpenTUITypes>,
			fieldset: NULL_FIELDSET,
			labelable: NULL_LABELABLE,
		},
	);
	sw.connect();
	SwitchRootContext.set(sw);

	// 4. Own wiring
	function toggle(event: KeyEvent | MouseEvent) {
		const details: SwitchRootChangeEventDetails = createChangeEventDetails<
			typeof REASONS.none,
			{},
			OpenTUITypes
		>(REASONS.none, event, undefined, {});
		sw.toggle(details);
	}

	function onKeyDown(key: KeyEvent) {
		const pressKey = readPressKey(key);
		if (!pressKey || !pressesOnKey(pressKey, "whole", { native: false, composite: false })) return;
		key.preventDefault();
		toggle(key);
	}

	// A press toggles only if it ends on the switch it began on; leaving the switch ends it.
	let pressed = false;

	function onMouseDown(event: MouseEvent) {
		pressed = event.button === 0;
	}

	function onMouseUp(event: MouseEvent) {
		if (!pressed || event.button !== 0) return;
		pressed = false;
		toggle(event);
	}

	function onMouseOut() {
		pressed = false;
	}
</script>

<box {...rest} focusable={!sw.disabled} {onKeyDown} {onMouseDown} {onMouseUp} {onMouseOut}
	>{@render children?.({ state: sw.state })}</box
>
