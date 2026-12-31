<!--
  @component
  Groups all parts of the progress bar and provides the task completion status to screen readers.
  Renders a `<div>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { ProgressStore, type ProgressRootState } from "@sohedra/primitives-core/progress";

	import { Part, visuallyHidden, webPlatform } from "../../foundation/kernel/index.js";
	import { progressStateMapping } from "./progress-attributes.js";
	import { ProgressRootContext } from "./progress-context.js";
	import type { ProgressRootProps } from "./progress-types.js";

	// 1. Props
	let {
		value,
		min,
		max,
		format,
		locale,
		getAriaValueText,
		ref = $bindable(null),
		children,
		...rest
	}: ProgressRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const progress = new ProgressStore(
		() => ({ value, min, max, format, locale, getAriaValueText }),
		{ platform: webPlatform, labelId: sohedraId(uid, "label") },
	);
	progress.connect();
	ProgressRootContext.set(progress);
</script>

<!-- The hidden text makes screen readers read the label. -->
{#snippet content({ state }: { state: ProgressRootState })}
	{@render children?.({
		state,
	})}<span role="presentation" style={visuallyHidden}>x</span>
{/snippet}

<Part
	tag="div"
	bind:ref
	state={progress.state}
	attrs={progressStateMapping}
	aria-labelledby={progress.labelId.current}
	aria-valuemax={progress.max}
	aria-valuemin={progress.min}
	aria-valuenow={progress.clampedValue ?? undefined}
	aria-valuetext={progress.ariaValueText}
	role="progressbar"
	user={rest}
	body={content}
/>
