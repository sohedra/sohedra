<!--
  @component
  Groups related items with the corresponding label. Renders a `<view>` element.
-->
<script module lang="ts">
	import type { SelectGroupState } from "@sohedra/primitives-core/select";

	const STATE: SelectGroupState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { SelectGroupContext, SelectRootContext } from "./select-context.js";
	import type { SelectGroupProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectGroupProps = $props();

	// 2. Store and context
	const group = {};
	SelectGroupContext.set(group);
	const filter = SelectRootContext.getOr(null)?.filter ?? null;
</script>

<!-- A group that the query left no items in hides, its label included. -->
<Part bind:ref state={STATE} user={rest} hidden={filter?.matches.isGroupHidden(group)} />
