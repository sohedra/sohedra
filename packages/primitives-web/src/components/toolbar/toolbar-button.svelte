<!--
  @component
  A button that can be used as-is or as a trigger for other components. Renders a `<button>`
  element.
-->
<script lang="ts">
	import { ToolbarItemStore } from "@sohedra/primitives-core/toolbar";

	import { useButton } from "../../foundation/button/index.js";
	import { useRovingFocusItem } from "../../foundation/composite/index.js";
	import { Part, type WebTypes } from "../../foundation/kernel/index.js";
	import { ToolbarGroupContext, ToolbarRootContext } from "./toolbar-context.js";
	import type { ToolbarButtonProps } from "./toolbar-types.js";

	// 1. Props
	let {
		disabled,
		focusableWhenDisabled,
		nativeButton = true,
		ref = $bindable(null),
		...rest
	}: ToolbarButtonProps = $props();

	// 2. Store and context
	const root = ToolbarRootContext.get("Toolbar.Button");
	const item = new ToolbarItemStore<WebTypes>(() => ({ disabled, focusableWhenDisabled }), {
		root,
		group: ToolbarGroupContext.getOr(null),
	});

	// 3. Shared behaviours
	const rovingItem = useRovingFocusItem({ roving: root.roving, entry: item.entry });
	const button = useButton(() => ({
		disabled: item.disabled,
		native: nativeButton,
		focusableWhenDisabled: item.focusableWhenDisabled,
		composite: true,
	}));

	// 4. Own wiring
	// With a `render` snippet (another part, such as a Popover.Trigger or a Toggle), `disabled`
	// passes on after the user's props, so that part disables itself. Only `true` passes: a
	// `disabled="false"` attribute on a non-button still reads as disabled to some tools.
	const forwarded = $derived(rest.render ? { disabled: item.disabled || undefined } : undefined);
</script>

<Part
	tag="button"
	bind:ref
	state={item.state}
	{...rovingItem.props}
	user={rest}
	after={[forwarded, button.after]}
/>
