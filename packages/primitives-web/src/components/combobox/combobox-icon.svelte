<!--
  @component
  An icon that indicates that the trigger button opens the popup. Renders a `<span>` element.
-->
<script module lang="ts">
	import type { ComboboxIconState } from "./combobox-types.js";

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

<Part tag="span" bind:ref state={STATE} aria-hidden="true" user={rest} body={content} />
