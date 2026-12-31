<!--
  @component
  A text element displaying the current value. Renders a `<span>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { progressStateMapping } from "./progress-attributes.js";
	import { ProgressRootContext } from "./progress-context.js";
	import type { ProgressValueProps, ProgressValueState } from "./progress-types.js";

	// 1. Props
	let { ref = $bindable(null), children, ...rest }: ProgressValueProps = $props();

	// 2. Store and context
	const progress = ProgressRootContext.get("Progress.Value");
</script>

<!-- The formatted value (nothing while indeterminate), or the `children` snippet given it. -->
{#snippet content({ state }: { state: ProgressValueState })}
	{#if children}
		{@render children({
			formattedValue: progress.formattedValueArgument,
			value: progress.value,
			state,
		})}
	{:else if progress.displayedValue !== null}
		{progress.displayedValue}
	{/if}
{/snippet}

<Part
	tag="span"
	bind:ref
	state={progress.state}
	attrs={progressStateMapping}
	aria-hidden={true}
	user={rest}
	body={content}
/>
