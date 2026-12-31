<!--
  @component
  An icon that says that the trigger opens a popup. Renders a `<text>` element.
-->
<script module lang="ts">
	import type { ComboboxIconState } from "@sohedra/primitives-core/combobox";

	const STATE: ComboboxIconState = {};
</script>

<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import type { ComboboxIconProps } from "./combobox-types.js";

	// 1. Props
	let { ref = $bindable(null), children, ...rest }: ComboboxIconProps = $props();
</script>

<!-- The user's `children`, else a down arrow. -->
{#snippet content({ state }: { state: ComboboxIconState })}
	{#if children}
		{@render children({
			state,
		})}
	{:else}
		▼
	{/if}
{/snippet}

<Part tag="text" bind:ref state={STATE} accessibility-element={false} user={rest} body={content} />
