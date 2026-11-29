<!--
  @component
  Groups a shared legend with related controls. Renders a `<fieldset>` element.
-->
<script lang="ts">
	import { FieldsetStore } from "@sohedra/primitives-core/fieldset";
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { FieldsetRootContext, NULL_FIELDSET } from "../../foundation/form/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import type { FieldsetRootProps } from "./fieldset-types.js";

	// 1. Props
	let { disabled, ref = $bindable(null), ...rest }: FieldsetRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const fieldset = new FieldsetStore(() => ({ disabled }), {
		parent: FieldsetRootContext.getOr(NULL_FIELDSET),
		legendId: sohedraId(uid, "legend"),
	});
	fieldset.connect();
	FieldsetRootContext.set(fieldset);
</script>

<Part
	tag="fieldset"
	bind:ref
	state={fieldset.state}
	aria-labelledby={fieldset.legendId}
	disabled={fieldset.disabled}
	user={rest}
/>
