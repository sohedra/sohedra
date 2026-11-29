<!--
  @component
  Contains the progress bar indicator. Renders a `<div>` element.
-->
<script lang="ts">
	import { Part } from "../../foundation/kernel/index.js";
	import { progressStateMapping } from "./progress-attributes.js";
	import { ProgressRootContext } from "./progress-context.js";
	import type { ProgressTrackProps } from "./progress-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ProgressTrackProps = $props();

	// 2. Store and context
	const progress = ProgressRootContext.get("Progress.Track");
</script>

<Part tag="div" bind:ref state={progress.state} attrs={progressStateMapping} user={rest} />
