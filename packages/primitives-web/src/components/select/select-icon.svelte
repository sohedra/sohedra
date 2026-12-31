<!--
  @component
  An icon that indicates that the trigger button opens a select popup. Renders a `<span>`
  element.
-->
<script lang="ts">
	import type { SelectIconState } from "@sohedra/primitives-core/select";

	import { Part } from "../../foundation/kernel/index.js";
	import { selectIconStateMapping } from "./select-attributes.js";
	import { SelectRootContext } from "./select-context.js";
	import type { SelectIconProps } from "./select-types.js";

	// 1. Props
	let { ref = $bindable(null), children, ...rest }: SelectIconProps = $props();

	// 2. Store and context
	const select = SelectRootContext.get("Select.Icon");
</script>

<!-- The user's `children`, else a down arrow. -->
{#snippet content({ state }: { state: SelectIconState })}
	{#if children}
		{@render children({
			state,
		})}
	{:else}
		▼
	{/if}
{/snippet}

<Part
	tag="span"
	bind:ref
	state={select.iconState}
	attrs={selectIconStateMapping}
	aria-hidden="true"
	user={rest}
	body={content}
/>
