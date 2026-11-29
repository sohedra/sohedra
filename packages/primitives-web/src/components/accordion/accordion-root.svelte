<!--
  @component
  Groups all parts of the accordion. Renders a `<div>` element.
-->
<script lang="ts" generics="Value = unknown">
	import { AccordionStore } from "@sohedra/primitives-core/accordion";
	import { bound } from "@sohedra/primitives-core/foundation/kernel";

	import { observeOrder } from "../../foundation/collection/index.js";
	import { Part, webPlatform, type WebTypes } from "../../foundation/kernel/index.js";
	import { accordionRootStateMapping } from "./accordion-attributes.js";
	import { AccordionRootContext } from "./accordion-context.js";
	import type { AccordionRootProps } from "./accordion-types.js";

	// 1. Props
	let {
		value = $bindable(),
		defaultValue,
		onValueChange,
		disabled,
		multiple,
		orientation,
		hiddenUntilFound,
		keepMounted,
		// Deprecated: it no longer affects keyboard focus.
		loopFocus: _loopFocus,
		ref = $bindable(null),
		...rest
	}: AccordionRootProps<Value> = $props();

	// 2. Store and context
	const accordion = new AccordionStore<WebTypes, Value>(
		() => ({
			defaultValue,
			onValueChange,
			disabled,
			multiple,
			orientation,
			hiddenUntilFound,
			keepMounted,
		}),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			order: webPlatform.order,
			scheduler: webPlatform.scheduler,
		},
	);
	accordion.connect();
	// Boundary: a context holds one store type; the items read the value only through `isOpen`,
	// whatever its type.
	AccordionRootContext.set(accordion as unknown as AccordionStore<WebTypes>);

	// 3. Shared behaviours
	// The items' order follows the document when they move without remounting.
	accordion.collection.connectOrder(observeOrder);
</script>

<Part tag="div" bind:ref state={accordion.state} attrs={accordionRootStateMapping} user={rest} />
