<!--
  @component
  Visualizes the completion status of the task. Renders a `<view>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { progressStateMapping } from "./progress-attributes.js";
	import { ProgressRootContext } from "./progress-context.js";
	import type { ProgressIndicatorProps } from "./progress-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ProgressIndicatorProps = $props();

	// 2. Store and context
	const progress = ProgressRootContext.get("Progress.Indicator");
</script>

<!-- No width while indeterminate. -->
<Part
	bind:ref
	state={progress.state}
	attrs={progressStateMapping}
	style={
		progress.percentageValue === null
			? undefined
			: `width: ${progress.percentageValue}%; height: 100%`
	}
	user={rest}
/>
