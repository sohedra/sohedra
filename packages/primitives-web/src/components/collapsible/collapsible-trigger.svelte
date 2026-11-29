<!--
  @component
  A button that opens and closes the collapsible panel. Renders a `<button>` element.
-->
<script lang="ts">
	import { collapsibleTriggerState } from "@sohedra/primitives-core/collapsible";

	import { Part } from "../../foundation/kernel/index.js";
	import { collapsibleTriggerStateMapping } from "./collapsible-attributes.js";
	import { CollapsibleRootContext } from "./collapsible-context.js";
	import { useCollapsibleToggle } from "./collapsible-toggle.js";
	import type { CollapsibleTriggerProps } from "./collapsible-types.js";

	// 1. Props
	let {
		disabled,
		nativeButton = true,
		ref = $bindable(null),
		...rest
	}: CollapsibleTriggerProps = $props();

	// 2. Store and context
	const collapsible = CollapsibleRootContext.get("Collapsible.Trigger");

	// 3. Shared behaviours
	// The trigger's own `disabled` wins over the root's.
	const triggerDisabled = $derived(disabled ?? collapsible.disabled);
	const toggle = useCollapsibleToggle(collapsible, () => ({
		disabled: triggerDisabled,
		native: nativeButton,
	}));
	const state = $derived(collapsibleTriggerState(collapsible.state, triggerDisabled));
</script>

<Part
	tag="button"
	bind:ref
	{state}
	attrs={collapsibleTriggerStateMapping}
	{...toggle.props}
	user={rest}
	after={toggle.after}
/>
