<!--
  @component
  A button that opens and closes the collapsible panel. Renders a `<button>` element.
-->
<script lang="ts">
	import { CollapsibleTriggerStore } from "@sohedra/primitives-core/collapsible";

	import { Part, type WebTypes } from "../../foundation/kernel/index.js";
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
	const trigger = new CollapsibleTriggerStore<WebTypes>(() => ({ disabled }), {
		collapsible: CollapsibleRootContext.get("Collapsible.Trigger"),
	});

	// 3. Shared behaviours
	const toggle = useCollapsibleToggle(trigger, () => ({ native: nativeButton }));
</script>

<Part
	tag="button"
	bind:ref
	state={trigger.state}
	attrs={collapsibleTriggerStateMapping}
	{...toggle.props}
	user={rest}
	after={toggle.after}
/>
