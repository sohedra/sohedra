<!--
  @component
  A button that opens and closes the corresponding panel. Renders a `<button>` element.
-->
<script lang="ts">
	import type { Attachment } from "svelte/attachments";

	import { attachmentProps, Part } from "../../foundation/kernel/index.js";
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

	// 3. Shared behaviours
	// Disabled when the trigger or its item is.
	const toggle = useCollapsibleToggle(item.collapsible, () => ({
		disabled: Boolean(disabled) || item.disabled,
		native: nativeButton,
	}));

	// 4. Own wiring
	// An empty id counts as none.
	const registeredId = $derived(id || undefined);
	// The panel's `aria-labelledby` names the trigger's id while the trigger is attached.
	const attachTriggerId: Attachment = () => item.registerTrigger(registeredId);
	const registration = attachmentProps(attachTriggerId);
	const own = $derived({
		id: registeredId ?? item.defaultTriggerId,
		...toggle.props,
		...registration,
	});
</script>

<Part
	tag="button"
	bind:ref
	state={item.state}
	attrs={accordionTriggerStateMapping}
	{...own}
	user={rest}
	after={toggle.after}
/>
