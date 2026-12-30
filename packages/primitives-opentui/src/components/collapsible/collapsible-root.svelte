<!--
  @component
  Groups all parts of the collapsible. Renders a `<box>` element.
-->
<script lang="ts">
	import { CollapsibleStore } from "@sohedra/primitives-core/collapsible";
	import { bound, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part, usePlatform, type OpenTUITypes } from "../../foundation/kernel/index.js";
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
	const collapsible = new CollapsibleStore<OpenTUITypes>(
		() => ({ defaultOpen, onOpenChange, disabled }),
		{
			open: bound(
				() => open,
				(next) => (open = next),
			),
			defaultPanelId: sohedraId(uid),
			scheduler: usePlatform().scheduler,
		},
	);
	collapsible.connect();
	CollapsibleRootContext.set(collapsible);
</script>

<Part bind:ref state={collapsible.state} user={rest} />
