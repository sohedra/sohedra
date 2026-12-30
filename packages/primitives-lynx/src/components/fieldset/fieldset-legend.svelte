<!--
  @component
  A heading for the fieldset. Renders a `<view>` element.
-->
<script lang="ts">
	import { FieldsetRootContext } from "../../foundation/form/index.js";
	import { Part } from "../../foundation/kernel/index.js";
	import type { FieldsetLegendProps } from "./fieldset-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: FieldsetLegendProps = $props();

	// 2. Store and context
	const fieldset = FieldsetRootContext.get("Fieldset.Legend");
</script>

<Part
	bind:ref
	state={fieldset.state}
	accessibility-heading={true}
	accessibility-traits="header"
	user={rest}
/>
