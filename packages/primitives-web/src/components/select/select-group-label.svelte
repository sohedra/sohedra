<!--
  @component
  An accessible label that is automatically associated with its parent group. Renders a `<div>`
  element.
-->
<script module lang="ts">
	import type { SelectGroupLabelState } from "./select-types.js";

	const STATE: SelectGroupLabelState = {};
</script>

<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part, useClaimedId } from "../../foundation/kernel/index.js";
	import { SelectGroupContext } from "./select-context.js";
	import type { SelectGroupLabelProps } from "./select-types.js";

	// 1. Props
	let { id, ref = $bindable(null), ...rest }: SelectGroupLabelProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const labelId = SelectGroupContext.get("Select.GroupLabel");

	// 3. Shared behaviours
	// The group is labelled by this element while it is in the document.
	const claimed = useClaimedId(labelId, () => ({ id }), { defaultId: sohedraId(uid) });
</script>

<Part tag="div" bind:ref state={STATE} {...claimed.props} aria-hidden="true" user={rest} />
