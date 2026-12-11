<!--
  @component
  Represents the switch itself. Renders a `<view>` element.
-->
<script lang="ts">
	import type { LynxTouchEvent } from "@sohedra/lynx/elements";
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
	import { SwitchStore } from "@sohedra/primitives-core/switch";

	import type { LynxTypes } from "../../foundation/kernel/index.js";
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
	const sw = new SwitchStore<LynxTypes>(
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
			// Lynx has no Field yet; core's null field holds no element, so it is Lynx's too.
			field: NULL_FIELD as FieldRootView<LynxTypes>,
			fieldset: NULL_FIELDSET,
			labelable: NULL_LABELABLE,
		},
	);
	sw.connect();
	SwitchRootContext.set(sw);

	// 4. Own wiring
	function ontap(event: LynxTouchEvent) {
		const details: SwitchRootChangeEventDetails = createChangeEventDetails<
			typeof REASONS.none,
			{},
			LynxTypes
		>(REASONS.none, event, undefined, {});
		sw.toggle(details);
	}
</script>

<view
	{...rest}
	accessibility-element={true}
	accessibility-traits="button"
	accessibility-role-description="switch"
	{ontap}>{@render children?.({ state: sw.state })}</view
>
