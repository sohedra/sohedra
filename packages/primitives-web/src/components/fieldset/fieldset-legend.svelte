<!--
  @component
  An accessible label that is automatically associated with the fieldset. Renders a `<div>`
  element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { FieldsetRootContext } from "../../foundation/form/index.js";
	import { Part, useClaimedId } from "../../foundation/kernel/index.js";
	import type { FieldsetLegendProps } from "./fieldset-types.js";

	// 1. Props
	let { id, ref = $bindable(null), ...rest }: FieldsetLegendProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const fieldset = FieldsetRootContext.get("Fieldset.Legend");

	// 3. Shared behaviours
	// The fieldset's `aria-labelledby` names this id while the element is in the document, and from
	// the server render on.
	const claimed = useClaimedId(fieldset.legendClaim, () => ({ id }), {
		defaultId: sohedraId(uid),
	});
</script>

<Part tag="div" bind:ref state={fieldset.state} {...claimed.props} user={rest} />
