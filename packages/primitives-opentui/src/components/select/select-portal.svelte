<!--
  @component
  A layer above the app for the popup, at the renderer's root. Renders a `<box>` element.
-->
<script module lang="ts">
	import type { SelectPortalState } from "./select-types.js";

	const STATE: SelectPortalState = {};
</script>

<script lang="ts">
	import { Portal } from "@sohedra/svelte-opentui";

	import { Part } from "../../foundation/kernel/index.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectPortalProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: SelectPortalProps = $props();

	// 2. Store and context
	// The items stay there, hidden, once the trigger had focus: typing on it chooses one.
	const select = SelectRootContext.get("Select.Portal");
</script>

{#if select.portalMounted}
	<Portal>
		<Part bind:ref state={STATE} user={rest} after={{ position: "absolute" }} />
	</Portal>
{/if}
