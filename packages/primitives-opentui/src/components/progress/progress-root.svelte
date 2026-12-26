<!--
  @component
  Groups all parts of the progress bar.
  Renders a `<box>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";
	import { ProgressStore } from "@sohedra/primitives-core/progress";

	import { Part, usePlatform, type OpenTUITypes } from "../../foundation/kernel/index.js";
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
	const progress = new ProgressStore<OpenTUITypes>(
		() => ({ value, min, max, format, locale, getAriaValueText }),
		{ platform: usePlatform(), labelId: sohedraId(uid, "label") },
	);
	progress.connect();
	ProgressRootContext.set(progress);
</script>

<Part bind:ref state={progress.state} user={rest} />
