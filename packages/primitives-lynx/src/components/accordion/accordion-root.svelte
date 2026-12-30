<!--
  @component
  Groups all parts of the accordion. Renders a `<view>` element.
-->
<script lang="ts" generics="Value = unknown">
	import { AccordionStore } from "@sohedra/primitives-core/accordion";
	import { bound } from "@sohedra/primitives-core/foundation/kernel";

	import { lynxPlatform, Part, type LynxTypes } from "../../foundation/kernel/index.js";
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
		keepMounted,
		ref = $bindable(null),
		...rest
	}: AccordionRootProps<Value> = $props();

	// 2. Store and context
	const { order, scheduler } = lynxPlatform;
	const accordion = new AccordionStore<LynxTypes, Value>(
		() => ({
			defaultValue,
			onValueChange,
			disabled,
			multiple,
			orientation,
			hiddenUntilFound: undefined,
			keepMounted,
		}),
		{
			value: bound(
				() => value,
				(next) => (value = next),
			),
			order,
			scheduler,
		},
	);
	accordion.connect();
	AccordionRootContext.set(accordion);
</script>

<Part bind:ref state={accordion.state} attrs={accordionRootStateMapping} user={rest} />
