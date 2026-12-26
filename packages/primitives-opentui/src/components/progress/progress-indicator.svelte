<!--
  @component
  Visualizes the completion status of the task. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { ProgressRootContext } from "./progress-context.js";
	import type { ProgressIndicatorProps } from "./progress-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ProgressIndicatorProps = $props();

	// 2. Store and context
	const progress = ProgressRootContext.get("Progress.Indicator");
</script>

<!-- No width while indeterminate. Hidden at zero, which OpenTUI would draw one cell wide. -->
<Part
	bind:ref
	state={progress.state}
	{...progress.percentageValue === null
		? {}
		: { width: `${progress.percentageValue}%`, height: "100%" }}
	user={rest}
	hidden={progress.percentageValue === 0}
/>
