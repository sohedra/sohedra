<!--
  @component
  A button that opens and closes the collapsible panel. Renders a `<box>` element.
-->
<script lang="ts">
	import { CollapsibleTriggerStore } from "@sohedra/primitives-core/collapsible";

	import { useFieldsetButton } from "../../foundation/form/index.js";
	import { Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { CollapsibleRootContext } from "./collapsible-context.js";
	import { useCollapsibleToggle } from "./collapsible-toggle.js";
	import type { CollapsibleTriggerProps } from "./collapsible-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: CollapsibleTriggerProps = $props();

	// 2. Store and context
	const fieldset = useFieldsetButton();
	const trigger = new CollapsibleTriggerStore<OpenTUITypes>(
		() => ({ disabled: fieldset.disabled || disabled }),
		{
			collapsible: CollapsibleRootContext.get("Collapsible.Trigger"),
		},
	);

	// 3. Shared behaviours
	const toggle = useCollapsibleToggle(trigger);
</script>

<Part bind:ref state={trigger.state} {...toggle.props} user={rest} after={toggle.after} />
