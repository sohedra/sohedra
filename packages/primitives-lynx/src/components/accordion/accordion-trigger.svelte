<!--
  @component
  A button that opens and closes the corresponding panel. Renders a `<view>` element.
-->
<script lang="ts">
	import { AccordionTriggerStore } from "@sohedra/primitives-core/accordion";

	import { useFieldsetButton } from "../../foundation/form/index.js";
	import { Part, type LynxTypes } from "../../foundation/kernel/index.js";
	import { useCollapsibleToggle } from "../collapsible/collapsible-toggle.js";
	import { accordionTriggerStateMapping } from "./accordion-attributes.js";
	import { AccordionItemContext } from "./accordion-context.js";
	import type { AccordionTriggerProps } from "./accordion-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: AccordionTriggerProps = $props();

	// 2. Store and context
	const fieldset = useFieldsetButton();
	const trigger = new AccordionTriggerStore<LynxTypes>(
		() => ({ disabled: fieldset.disabled || disabled }),
		{
			item: AccordionItemContext.get("Accordion.Trigger"),
		},
	);

	// 3. Shared behaviours
	const toggle = useCollapsibleToggle(trigger);
</script>

<Part
	bind:ref
	state={trigger.state}
	attrs={accordionTriggerStateMapping}
	{...toggle.props}
	user={rest}
	after={toggle.after}
/>
