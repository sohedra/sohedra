<!--
  @component
  A button that opens and closes the corresponding panel. Renders a `<button>` element.
-->
<script lang="ts">
	import { AccordionTriggerStore } from "@sohedra/primitives-core/accordion";
	import { untrack } from "svelte";
	import type { Attachment } from "svelte/attachments";

	import { attachmentProps, Part, type WebTypes } from "../../foundation/kernel/index.js";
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
	// An empty id counts as none.
	const registeredId = $derived(id || undefined);
	// The panel's `aria-labelledby` names the trigger's id while the trigger is attached.
	const attachTriggerId: Attachment = () => {
		const triggerId = registeredId;
		return untrack(() => item.registerTrigger(triggerId));
	};
	const registration = attachmentProps(attachTriggerId);
	const own = $derived({
		...toggle.props,
		id: registeredId ?? item.defaultTriggerId,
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
