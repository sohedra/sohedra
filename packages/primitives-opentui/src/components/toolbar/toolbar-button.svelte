<!--
  @component
  A button that can be used as-is or as a trigger for other components. Renders a `<box>` element.
-->
<script lang="ts">
	import { ToolbarItemStore } from "@sohedra/primitives-core/toolbar";

	import { useButton } from "../../foundation/button/index.js";
	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import { attachmentProps, Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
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
	const item = new ToolbarItemStore<OpenTUITypes>(() => ({ disabled, focusableWhenDisabled }), {
		root,
		group: ToolbarGroupContext.getOr(null),
	});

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
		composite: true,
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
