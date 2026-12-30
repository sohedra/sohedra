<!--
  @component
  Groups all parts of the collapsible. Renders a `<view>` element.
-->
<script lang="ts">
	import { CollapsibleStore } from "@sohedra/primitives-core/collapsible";
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { lynxPlatform, Part, type LynxTypes } from "../../foundation/kernel/index.js";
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
	const collapsible = new CollapsibleStore<LynxTypes>(
		() => ({ defaultOpen, onOpenChange, disabled }),
		{
			open: bound(
				() => open,
				(next) => (open = next),
			),
			defaultPanelId: sohedraId(uid),
			scheduler: lynxPlatform.scheduler,
		},
	);
	collapsible.connect();
	CollapsibleRootContext.set(collapsible);
</script>

<Part bind:ref state={collapsible.state} attrs={collapsibleStateMapping} user={rest} />
