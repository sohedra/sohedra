<!--
  @component
  Groups all parts of the progress bar and provides the task completion status to screen readers.
  Renders a `<view>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { ProgressStore } from "@sohedra/primitives-core/progress";

	import { lynxPlatform, Part, type LynxTypes } from "../../foundation/kernel/index.js";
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
		...rest
	}: ProgressRootProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const progress = new ProgressStore<LynxTypes>(
		() => ({ value, min, max, format, locale, getAriaValueText }),
		{ platform: lynxPlatform, labelId: sohedraId(uid, "label") },
	);
	progress.connect();
	ProgressRootContext.set(progress);

	// 4. Own wiring
	// While indeterminate, core's own words would be English in any app: only the app's are sent.
	const valueText = $derived(
		progress.status === "indeterminate" && !getAriaValueText ? undefined : progress.ariaValueText,
	);
</script>

<Part
	bind:ref
	state={progress.state}
	attrs={progressStateMapping}
	accessibility-element={true}
	accessibility-role-description="progressbar"
	accessibility-value={valueText}
	user={rest}
/>
