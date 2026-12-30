<!--
  @component
  Visualizes the completion status of the task. Renders a `<box>` element.
-->
<script lang="ts">
	import { Part, useDirection } from "../../foundation/kernel/index.js";
	import { ProgressRootContext } from "./progress-context.js";
	import type { ProgressIndicatorProps } from "./progress-types.js";

	// 1. Props
	let { ref = $bindable(null), ...rest }: ProgressIndicatorProps = $props();

	// 2. Store and context
	const progress = ProgressRootContext.get("Progress.Indicator");
	const direction = useDirection();

	// 4. Own wiring
	// It fills from where a line of text starts. While indeterminate, its place is the app's.
	const place = $derived(
		progress.percentageValue === null
			? {}
			: ({
					width: `${progress.percentageValue}%`,
					height: "100%",
					alignSelf: direction.current === "rtl" ? "flex-end" : "auto",
				} as const),
	);
</script>

<!-- Hidden at zero, where OpenTUI still draws what is in it. -->
<Part
	bind:ref
	state={progress.state}
	{...place}
	user={rest}
	hidden={progress.percentageValue === 0}
/>
