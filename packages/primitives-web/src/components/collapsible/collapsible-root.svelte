<!--
  @component
  Groups all parts of the collapsible. Renders a `<div>` element.
-->
<script lang="ts">
	import { CollapsibleStore } from "@sohedra/primitives-core/collapsible";
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part, webScheduler, type WebTypes } from "../../foundation/kernel/index.js";
	import { collapsibleStateMapping } from "./collapsible-attributes.js";
	import { CollapsibleRootContext } from "./collapsible-context.js";
	import type { CollapsibleRootProps } from "./collapsible-types.js";

	// 1. Props
	let {
		open = $bindable(),
		defaultOpen,
		onOpenChange,
		disabled,
		ref = $bindable(null),
		...rest
	}: CollapsibleRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const collapsible = new CollapsibleStore<WebTypes>(
		() => ({ defaultOpen, onOpenChange, disabled }),
		{
			open: bound(
				() => open,
				(next) => (open = next),
			),
			defaultPanelId: sohedraId(uid),
			scheduler: webScheduler,
		},
	);
	collapsible.connect();
	CollapsibleRootContext.set(collapsible);
</script>

<Part tag="div" bind:ref state={collapsible.state} attrs={collapsibleStateMapping} user={rest} />
