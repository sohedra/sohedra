<!--
  @component
  A two-state button that can be on or off. Renders a `<view>` element.
-->
<script lang="ts" generics="Value extends string = string">
	import {
		bound,
		createChangeEventDetails,
		REASONS,
		sohedraId,
	} from "@sohedra/primitives-core/foundation/kernel";
	import { ToggleStore } from "@sohedra/primitives-core/toggle";

	import { isOuterDisabled, useButton, type PressEvent } from "../../foundation/button/index.js";
	import { CompositeRootContext, useRovingFocusItem } from "../../foundation/composite/index.js";
	import { useFieldsetButton } from "../../foundation/form/index.js";
	import { attachmentProps, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { ToggleGroupContext } from "../toggle-group/toggle-group-context.js";
	import type { ToggleChangeEventDetails, ToggleProps } from "./toggle-types.js";

	// 1. Props
	let {
		pressed = $bindable(),
		defaultPressed,
		onPressedChange,
		disabled,
		value,
		ref = $bindable(null),
		...rest
	}: ToggleProps<Value> = $props();

	const uid = $props.id();

	// 2. Store and context
	const group = ToggleGroupContext.getOr(null);
	const roving = CompositeRootContext.getOr(null);
	const fieldset = useFieldsetButton();
	const toggle = new ToggleStore<LynxTypes>(
		() => ({
			defaultPressed,
			onPressedChange,
			disabled: disabled || fieldset.disabled || isOuterDisabled(rest),
			value,
		}),
		{
			pressed: bound(
				() => pressed,
				(next) => (pressed = next),
			),
			group,
			roving,
			fallbackValue: sohedraId(uid),
		},
	);
	toggle.connect();

	// 3. Shared behaviours
	// A toggle in a group is an item of its roving tab stop: the group's, or its toolbar's.
	const item =
		roving && toggle.entry
			? useRovingFocusItem({ roving, entry: toggle.entry }, () => ({
					disabled: toggle.disabled,
					unfocusable: toggle.disabled,
					label: undefined,
				}))
			: null;
	const itemProps = item && { ...item.props, ...attachmentProps(item.attach) };
	const button = useButton(() => ({ disabled: toggle.disabled, selected: toggle.pressed }));

	// 4. Own wiring
	function ontap(event: PressEvent) {
		const details: ToggleChangeEventDetails = createChangeEventDetails<
			typeof REASONS.none,
			{},
			LynxTypes
		>(REASONS.none, event, undefined, {});
		toggle.toggle(details);
	}
</script>

<Part bind:ref state={toggle.state} {...itemProps} {ontap} user={rest} after={button.after} />
