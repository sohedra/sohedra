<!--
  @component
  Displays custom content based on the field's validity. Renders no element: the `children`
  snippet receives `{ state }`.
-->
<script lang="ts">
	import { FieldValidityStore } from "@sohedra/primitives-core/field";

	import { FieldRootContext } from "../../foundation/form/index.js";
	import { webPlatform, type WebTypes } from "../../foundation/kernel/index.js";
	import type { FieldValidityProps } from "./field-types.js";

	// 1. Props
	let { children }: FieldValidityProps = $props();

	// 2. Store and context
	const validity = new FieldValidityStore<WebTypes>({
		field: FieldRootContext.get("Field.Validity"),
		platform: webPlatform,
	});
	validity.connect();
</script>

{@render children({ state: validity.state })}
