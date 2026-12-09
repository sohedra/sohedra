<!--
  @component
  An accessible label that is automatically associated with its parent group. Renders a `<div>`
  element.
-->
<script module lang="ts">
	import type { ComboboxGroupLabelState } from "./combobox-types.js";

	const STATE: ComboboxGroupLabelState = {};
</script>

<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part, useClaimedId } from "../../foundation/kernel/index.js";
	import { ComboboxGroupContext } from "./combobox-context.js";
	import type { ComboboxGroupLabelProps } from "./combobox-types.js";

	// 1. Props
	let { id, ref = $bindable(null), ...rest }: ComboboxGroupLabelProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const group = ComboboxGroupContext.get("Combobox.GroupLabel");

	// 3. Shared behaviours
	// The group is labelled by this element while it is in the document.
	const claimed = useClaimedId(group.labelClaim, () => ({ id }), { defaultId: sohedraId(uid) });
</script>

<Part tag="div" bind:ref state={STATE} {...claimed.props} aria-hidden="true" user={rest} />
