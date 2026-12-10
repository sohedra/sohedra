<!-- Hands the enclosing tooltip's store out, for the tests to read. -->
<script lang="ts">
	import type { TooltipStore } from "@sohedra/primitives-core/tooltip";

	import { TooltipRootContext } from "#lib/components/tooltip/tooltip-context.js";
	import type { WebTypes } from "#lib/foundation/kernel/index.js";

	let { onStore }: { onStore: (store: TooltipStore<unknown, WebTypes>) => void } = $props();

	// svelte-ignore state_referenced_locally
	onStore(TooltipRootContext.get("Tooltip.StoreProbe"));
</script>
