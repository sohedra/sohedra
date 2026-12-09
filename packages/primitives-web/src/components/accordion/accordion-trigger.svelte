<!--
  @component
  A button that opens and closes the corresponding panel. Renders a `<button>` element.
-->
<script lang="ts">
	import { AccordionTriggerStore } from "@sohedra/primitives-core/accordion";

	import {
		attachmentProps,
		attachRenderedId,
		Part,
		type WebTypes,
	} from "../../foundation/kernel/index.js";
	import { useCollapsibleToggle } from "../collapsible/collapsible-toggle.js";
	import { accordionTriggerStateMapping } from "./accordion-attributes.js";
	import { AccordionItemContext } from "./accordion-context.js";
	import type { AccordionTriggerProps } from "./accordion-types.js";

	// 1. Props
	let {
		disabled,
		nativeButton = true,
		id,
		ref = $bindable(null),
		...rest
	}: AccordionTriggerProps = $props();

	// 2. Store and context
	const item = AccordionItemContext.get("Accordion.Trigger");
	const trigger = new AccordionTriggerStore<WebTypes>(() => ({ disabled }), { item });

	// 3. Shared behaviours
	const toggle = useCollapsibleToggle(trigger, () => ({ native: nativeButton }));

	// 4. Own wiring
	// The panel's `aria-labelledby` names the id the trigger renders with while it is in the
	// document (an empty id counts as none).
	const registration = attachmentProps(
		attachRenderedId((renderedId) =>
			item.registerTrigger(renderedId === item.defaultTriggerId ? undefined : renderedId || null),
		),
	);
	const own = $derived({
		...toggle.props,
		id: id || item.defaultTriggerId,
		...registration,
	});
</script>

<Part
	tag="button"
	bind:ref
	state={trigger.state}
	attrs={accordionTriggerStateMapping}
	{...own}
	user={rest}
	after={toggle.after}
/>
