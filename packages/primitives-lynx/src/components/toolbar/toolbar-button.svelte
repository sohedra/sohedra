<!--
  @component
  A button that can be used as-is or as a trigger for other components. Renders a `<view>` element.
-->
<script lang="ts">
	import { ToolbarItemStore } from "@sohedra/primitives-core/toolbar";

	import { isOuterDisabled, useButton } from "../../foundation/button/index.js";
	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import { useFieldsetButton } from "../../foundation/form/index.js";
	import { attachmentProps, Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { ToolbarGroupContext, ToolbarRootContext } from "./toolbar-context.js";
	import type { ToolbarButtonProps } from "./toolbar-types.js";

	// 1. Props
	let {
		disabled,
		focusableWhenDisabled,
		ref = $bindable(null),
		...rest
	}: ToolbarButtonProps = $props();

	// 2. Store and context
	const root = ToolbarRootContext.get("Toolbar.Button");
	const fieldset = useFieldsetButton();
	const item = new ToolbarItemStore<LynxTypes>(
		() => ({
			disabled: disabled || fieldset.disabled || isOuterDisabled(rest),
			focusableWhenDisabled: fieldset.disabled ? false : focusableWhenDisabled,
		}),
		{ root, group: ToolbarGroupContext.getOr(null) },
	);

	// 3. Shared behaviours
	const roving = useRovingFocusItem({ roving: root.roving, entry: item.entry }, () => ({
		disabled: item.disabled,
		unfocusable: item.disabled && !item.focusableWhenDisabled,
		label: undefined,
	}));
	const attachment = attachmentProps(roving.attach);
	const button = useButton(() => ({
		disabled: item.disabled,
		focusableWhenDisabled: item.focusableWhenDisabled,
	}));

	// 4. Own wiring
	// Rendered as another part (a Popover.Trigger, a Toggle), that part disables itself too.
	const forwarded = $derived(rest.render ? { disabled: item.disabled || undefined } : undefined);
</script>

<Part
	bind:ref
	state={item.state}
	{...roving.props}
	{...attachment}
	user={rest}
	after={[forwarded, button.after]}
/>
