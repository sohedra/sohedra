<!--
  @component
  An accessible label for the progress bar. Renders a `<span>` element.
-->
<script lang="ts">
	import { sohedraId } from "@sohedra/primitives-core/foundation/kernel";

	import { Part, useClaimedId } from "../../foundation/kernel/index.js";
	import { progressStateMapping } from "./progress-attributes.js";
	import { ProgressRootContext } from "./progress-context.js";
	import type { ProgressLabelProps } from "./progress-types.js";

	// 1. Props
	let { id, ref = $bindable(null), ...rest }: ProgressLabelProps = $props();

	const uid = $props.id();

	// 2. Store and context
	const progress = ProgressRootContext.get("Progress.Label");

	// 3. Shared behaviours
	// The progress bar's `aria-labelledby` names this id while the element is in the document:
	// claimed in effect timing, so the attribute appears after hydration and never names a missing
	// label.
	const claimed = useClaimedId(progress.labelId, () => ({ id }), { defaultId: sohedraId(uid) });
</script>

<Part
	tag="span"
	bind:ref
	state={progress.state}
	attrs={progressStateMapping}
	{...claimed.props}
	role="presentation"
	user={rest}
/>
