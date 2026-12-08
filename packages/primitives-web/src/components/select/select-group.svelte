<!--
  @component
  Groups related select items with the corresponding label. Renders a `<div>` element.
-->
<script module lang="ts">
	import type { SelectGroupState } from "./select-types.js";

	const STATE: SelectGroupState = {};
</script>

<script lang="ts">
	import { ClaimedValue, sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part } from "../../foundation/kernel/index.js";
	import { SelectGroupContext, SelectRootContext } from "./select-context.js";
	import type { SelectGroupProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectGroupProps = $props();

	const uid = $props.id();

	// 2. Store and context
	// The id of the label the group is labelled by, claimed by Select.GroupLabel, which renders
	// inside the group.
	const labelId = new ClaimedValue({ reserved: sohedraId(uid, "label"), expected: () => true });
	labelId.connect();
	SelectGroupContext.set(labelId);
	const filter = SelectRootContext.getOr(null)?.filter ?? null;

	// 4. Own wiring
	// In a filterable select, a group the query left no items in hides, its label included.
	const hidden = $derived(filter?.matches.isGroupHidden(labelId) || rest.hidden || undefined);
</script>

<Part
	tag="div"
	bind:ref
	state={STATE}
	role="group"
	aria-labelledby={labelId.current}
	user={rest}
	after={{ hidden }}
/>
