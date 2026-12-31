<!--
  @component
  A text element displaying the current value. Renders a `<text>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { progressStateMapping } from "./progress-attributes.js";
	import { ProgressRootContext } from "./progress-context.js";
	import type { ProgressValueProps, ProgressValueState } from "./progress-types.js";

	// 1. Props
	let { children, ref = $bindable(null), ...rest }: ProgressValueProps = $props();

	// 2. Store and context
	const progress = ProgressRootContext.get("Progress.Value");
</script>

<!-- The formatted value (nothing while indeterminate), or the `children` snippet given it. -->
{#snippet body({ state }: { state: ProgressValueState })}
	{#if children}
		{@render children({
			formattedValue: progress.formattedValueArgument,
			value: progress.value,
			state,
		})}
	{:else}
		{progress.displayedValue ?? ""}
	{/if}
{/snippet}

<Part
	tag="text"
	bind:ref
	state={progress.state}
	attrs={progressStateMapping}
	accessibility-element={false}
	user={rest}
	{body}
/>
