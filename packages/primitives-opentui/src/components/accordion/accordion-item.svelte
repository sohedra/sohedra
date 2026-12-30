<!--
  @component
  Groups an accordion header with the corresponding panel. Renders a `<box>` element.
-->
<script lang="ts">
	import { AccordionItemStore } from "@sohedra/primitives-core/accordion";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { attachCollectionItem } from "../../foundation/collection/index.js";
	import { attachmentProps, Part, type OpenTUITypes } from "../../foundation/kernel/index.js";
	import { CollapsibleRootContext } from "../collapsible/collapsible-context.js";
	import { AccordionItemContext, AccordionRootContext } from "./accordion-context.js";
	import type { AccordionItemProps } from "./accordion-types.js";

	// 1. Props
	let {
		value,
		disabled,
		onOpenChange,
		ref = $bindable(null),
		...rest
	}: AccordionItemProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const accordion = AccordionRootContext.get("Accordion.Item");
	const item = new AccordionItemStore<OpenTUITypes>(() => ({ value, disabled, onOpenChange }), {
		root: accordion,
		ids: {
			value: sohedraId(uid),
			trigger: sohedraId(uid, "trigger"),
			panel: sohedraId(uid, "panel"),
		},
	});
	item.connect();
	AccordionItemContext.set(item);
	// Collapsible's parts placed in an item control its collapsible.
	CollapsibleRootContext.set(item.collapsible);

	// 3. Shared behaviours
	// The item registers with its accordion, which gives it its index in document order.
	const registration = attachmentProps(
		attachCollectionItem(item.entry, () => ({ disabled: item.disabled, label: undefined })),
	);
</script>

<Part bind:ref state={item.state} {...registration} user={rest} />
