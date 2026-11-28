<!--
  Hands `onStore` the form context value the enclosing Form provides, Form's store, which no part
  of the demo exposes.
-->
<script lang="ts">
	import type { FormView } from "@sohedra/primitives-core/foundation/form";

	import { FormContext } from "#lib/foundation/form/index.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	let { onStore }: { onStore: (store: FormView<WebTypes>) => void } = $props();

	const store = FormContext.get("FormContextProbe");
	// Once, at init: the store never changes.
	// svelte-ignore state_referenced_locally
	onStore(store);
</script>
